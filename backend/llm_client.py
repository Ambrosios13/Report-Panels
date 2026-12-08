"""
Unified LLM client supporting both vLLM (OpenAI-compatible) and local Ollama
via the official `ollama` Python SDK, with dynamic model discovery.
"""

import os
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, List, Optional, Tuple

import httpx

# Ollama is optional: vLLM deployments must start even when Ollama is absent.
try:
    from ollama import Client as OllamaClient
except ImportError:  # pragma: no cover - depends on deployment extras
    OllamaClient = None
try:
    from openai import OpenAI
except ImportError:  # pragma: no cover - depends on deployment extras
    OpenAI = None


DEFAULT_VLLM_BASE_URL = "http://ia.phcnet.usp.br:8000/v1"
DEFAULT_VLLM_API_KEY = "fake-key-vllm-local"
DEFAULT_VLLM_MODEL = "nvidia/Qwen3.6-35B-A3B-NVFP4"
DEFAULT_OLLAMA_HOST = "http://localhost:11434"
OLLAMA_NUM_PREDICT = 16384
# Ollama allocates the KV cache per request from options.num_ctx; its small
# default makes the server reject (or truncate) long document prompts.
DEFAULT_OLLAMA_MIN_CTX = 8192
DEFAULT_OLLAMA_MAX_CTX = 65536


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, "").strip() or default)
    except ValueError:
        return default


def _ollama_num_ctx(system_prompt: str, user_prompt: str) -> int:
    """Pick a context window large enough for the prompt plus the response."""
    fixed = _env_int("OLLAMA_NUM_CTX", 0)
    if fixed > 0:
        return fixed
    # ~3 chars/token is a conservative estimate for Portuguese text and JSON.
    needed = (len(system_prompt) + len(user_prompt)) // 3 + OLLAMA_NUM_PREDICT
    ctx = DEFAULT_OLLAMA_MIN_CTX
    while ctx < needed:
        ctx *= 2
    return min(ctx, _env_int("OLLAMA_MAX_CTX", DEFAULT_OLLAMA_MAX_CTX))


def _normalize_ollama_host(raw_host: Optional[str]) -> str:
    """Normalize OLLAMA_HOST (e.g. '0.0.0.0:11434') into a connectable client URL."""
    host = (raw_host or "").strip() or DEFAULT_OLLAMA_HOST
    if "://" not in host:
        host = f"http://{host}"
    # 0.0.0.0 is a server bind address, not a valid client destination on Windows.
    host = host.replace("://0.0.0.0", "://localhost").replace("://[::]", "://localhost")
    return host


def get_llm_config() -> Dict[str, str]:
    """Return current LLM configuration from environment variables."""
    provider = os.getenv("LLM_PROVIDER", "vllm").strip().lower()
    if provider == "openai":
        provider = "vllm"

    return {
        "provider": provider,
        "vllm_base_url": os.getenv("OPENAI_API_BASE", DEFAULT_VLLM_BASE_URL),
        "vllm_api_key": os.getenv("OPENAI_API_KEY", DEFAULT_VLLM_API_KEY),
        "vllm_model": os.getenv("LLM_MODEL", DEFAULT_VLLM_MODEL),
        "ollama_host": _normalize_ollama_host(os.getenv("OLLAMA_HOST", DEFAULT_OLLAMA_HOST)),
        "ollama_model": os.getenv("OLLAMA_MODEL", "").strip(),
    }


def list_vllm_models(
    base_url: Optional[str] = None,
    api_key: Optional[str] = None,
    timeout: float = 5.0,
) -> Dict[str, Any]:
    """Dynamically list models available on the configured vLLM endpoint."""
    config = get_llm_config()
    resolved_url = base_url or config["vllm_base_url"]
    resolved_key = api_key or config["vllm_api_key"]

    if OpenAI is None:
        return {
            "provider": "vllm",
            "available": False,
            "base_url": resolved_url,
            "models": [],
            "error": "Pacote 'openai' não instalado",
        }

    try:
        with httpx.Client(timeout=timeout) as http_client:
            client = OpenAI(base_url=resolved_url, api_key=resolved_key, http_client=http_client)
            response = client.models.list()
        models: List[Dict[str, Any]] = [
            {"id": m.id, "name": m.id}
            for m in getattr(response, "data", [])
            if getattr(m, "id", None)
        ]
        return {
            "provider": "vllm",
            "available": True,
            "base_url": resolved_url,
            "models": models,
            "error": None,
        }
    except Exception as exc:
        return {
            "provider": "vllm",
            "available": False,
            "base_url": resolved_url,
            "models": [],
            "error": str(exc),
        }


def list_ollama_models(
    host: Optional[str] = None,
    timeout: float = 5.0,
) -> Dict[str, Any]:
    """Dynamically list models available on the local Ollama instance."""
    config = get_llm_config()
    resolved_host = host or config["ollama_host"]

    if OllamaClient is None:
        return {
            "provider": "ollama",
            "available": False,
            "base_url": resolved_host,
            "models": [],
            "error": "Pacote opcional 'ollama' não instalado",
        }

    try:
        client = OllamaClient(host=resolved_host, timeout=timeout)
        response = client.list()
        models: List[Dict[str, Any]] = []
        for entry in getattr(response, "models", []):
            model_name = getattr(entry, "model", None) or getattr(entry, "name", None)
            if not model_name:
                continue
            details = getattr(entry, "details", None)
            models.append({
                "id": model_name,
                "name": model_name,
                "size": getattr(entry, "size", None),
                "parameter_size": getattr(details, "parameter_size", None) if details else None,
                "family": getattr(details, "family", None) if details else None,
            })

        return {
            "provider": "ollama",
            "available": True,
            "base_url": resolved_host,
            "models": models,
            "error": None,
        }
    except Exception as exc:
        return {
            "provider": "ollama",
            "available": False,
            "base_url": resolved_host,
            "models": [],
            "error": str(exc),
        }


def discover_models(timeout: float = 2.5) -> Dict[str, Any]:
    """Discover available models across both vLLM and Ollama providers."""
    config = get_llm_config()
    with ThreadPoolExecutor(max_workers=2) as executor:
        vllm_future = executor.submit(
            list_vllm_models,
            base_url=config["vllm_base_url"],
            api_key=config["vllm_api_key"],
            timeout=timeout,
        )
        ollama_future = executor.submit(
            list_ollama_models,
            host=config["ollama_host"],
            timeout=timeout,
        )
        vllm_info = vllm_future.result()
        ollama_info = ollama_future.result()

    active_provider = config["provider"]
    if active_provider == "auto":
        if vllm_info["available"] and vllm_info["models"]:
            active_provider = "vllm"
        elif ollama_info["available"] and ollama_info["models"]:
            active_provider = "ollama"
        else:
            active_provider = "vllm"

    if active_provider == "ollama":
        active_model = config["ollama_model"] or (
            ollama_info["models"][0]["id"] if ollama_info["models"] else ""
        )
    else:
        active_model = config["vllm_model"] or (
            vllm_info["models"][0]["id"] if vllm_info["models"] else ""
        )

    return {
        "configured_provider": config["provider"],
        "active_provider": active_provider,
        "active_model": active_model,
        "providers": {
            "vllm": vllm_info,
            "ollama": ollama_info,
        },
    }


def resolve_provider_and_model(
    provider: Optional[str] = None,
    model: Optional[str] = None,
) -> Tuple[str, str]:
    """Resolve which provider and model should be used for an LLM call."""
    config = get_llm_config()
    chosen_provider = (provider or config["provider"] or "vllm").strip().lower()
    if chosen_provider == "openai":
        chosen_provider = "vllm"

    if chosen_provider == "auto":
        vllm_info = list_vllm_models(config["vllm_base_url"], config["vllm_api_key"])
        if vllm_info["available"] and vllm_info["models"]:
            chosen_provider = "vllm"
        else:
            ollama_info = list_ollama_models(config["ollama_host"])
            if ollama_info["available"] and ollama_info["models"]:
                chosen_provider = "ollama"
            else:
                chosen_provider = "vllm"

    if chosen_provider == "ollama":
        chosen_model = (model or "").strip() or config["ollama_model"]
        if not chosen_model:
            ollama_info = list_ollama_models(config["ollama_host"])
            if ollama_info["models"]:
                chosen_model = ollama_info["models"][0]["id"]
            else:
                raise ValueError(
                    "Nenhum modelo disponível no Ollama. "
                    "Baixe um modelo (ex: 'ollama pull gemma4:26b-a4b-it-qat') ou defina OLLAMA_MODEL."
                )
        return "ollama", chosen_model

    if chosen_provider == "vllm":
        chosen_model = (model or "").strip() or config["vllm_model"]
        if not chosen_model:
            vllm_info = list_vllm_models(config["vllm_base_url"], config["vllm_api_key"])
            if vllm_info["models"]:
                chosen_model = vllm_info["models"][0]["id"]
            else:
                raise ValueError("Nenhum modelo configurado ou disponível no vLLM.")
        return "vllm", chosen_model

    raise ValueError(f"Provedor LLM não suportado: '{chosen_provider}'. Use 'vllm', 'ollama' ou 'auto'.")


def _call_ollama(
    host: str,
    model: str,
    system_prompt: str,
    user_prompt: str,
) -> str:
    """Invoke a local Ollama model using the official Ollama Python client."""
    if OllamaClient is None:
        raise RuntimeError(
            "O provedor Ollama foi selecionado, mas o pacote 'ollama' não está instalado. "
            "Instale as dependências do backend ou selecione vLLM."
        )
    num_ctx = _ollama_num_ctx(system_prompt, user_prompt)
    # Panels need plain JSON: reasoning tokens of thinking models would consume
    # num_predict and can leave message.content empty. Opt in with OLLAMA_THINK=true.
    think = os.getenv("OLLAMA_THINK", "false").strip().lower() in ("1", "true", "yes")
    print(f"[LLM][Ollama] Calling {model} via {host} (num_ctx={num_ctx}, think={think})...")
    client = OllamaClient(host=host)
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    def _chat(temperature: float):
        response = client.chat(
            model=model,
            messages=messages,
            think=think,
            options={
                "temperature": temperature,
                "top_p": 0.95,
                "num_predict": OLLAMA_NUM_PREDICT,
                "num_ctx": num_ctx,
            },
        )
        return getattr(getattr(response, "message", None), "content", None)

    content = _chat(0.4)
    if not content:
        print("[ERROR] Ollama returned empty content. Trying again...")
        content = _chat(0.5)

    if not content:
        raise ValueError("Ollama returned empty response after retry. Check model availability.")

    print(f"[LLM][Ollama] Response length: {len(content)} chars")
    return content


def _call_vllm(
    base_url: str,
    api_key: str,
    model: str,
    system_prompt: str,
    user_prompt: str,
) -> str:
    """Invoke a vLLM / OpenAI-compatible model."""
    if OpenAI is None:
        raise RuntimeError(
            "O provedor vLLM foi selecionado, mas o pacote 'openai' não está instalado. "
            "Instale as dependências do backend."
        )
    print(f"[LLM][vLLM] Calling {model} via {base_url}...")
    with httpx.Client(timeout=None) as http_client:
        client = OpenAI(base_url=base_url, api_key=api_key, http_client=http_client)
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]

        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.4,
            max_tokens=16384,
            top_p=0.95,
        )

        content = response.choices[0].message.content
        if content is None:
            print("[ERROR] vLLM returned None content. Trying again...")
            response = client.chat.completions.create(
                model=model,
                messages=messages,
                temperature=0.5,
                max_tokens=16384,
                top_p=0.95,
            )
            content = response.choices[0].message.content

    if content is None:
        raise ValueError("LLM returned empty response after retry. Check model availability.")

    print(f"[LLM][vLLM] Response length: {len(content)} chars")
    return content


def call_llm(
    system_prompt: str,
    user_prompt: str,
    provider: Optional[str] = None,
    model: Optional[str] = None,
) -> str:
    """Call the resolved LLM provider (vLLM or Ollama) and return raw text."""
    config = get_llm_config()
    resolved_provider, resolved_model = resolve_provider_and_model(provider=provider, model=model)

    if resolved_provider == "ollama":
        return _call_ollama(
            host=config["ollama_host"],
            model=resolved_model,
            system_prompt=system_prompt,
            user_prompt=user_prompt,
        )

    return _call_vllm(
        base_url=config["vllm_base_url"],
        api_key=config["vllm_api_key"],
        model=resolved_model,
        system_prompt=system_prompt,
        user_prompt=user_prompt,
    )
