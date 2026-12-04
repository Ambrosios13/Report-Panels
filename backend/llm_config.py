"""Resolve one provider for both generation and health checks."""
import os
from dataclasses import dataclass, field
from urllib.parse import urlsplit


@dataclass(frozen=True)
class LLMConfig:
    provider: str
    base_url: str
    model: str
    api_key: str = field(repr=False)
    max_tokens: int = 16384
    timeout: int = 240


def positive_integer(name, default):
    try:
        value = int(os.getenv(name, str(default)))
        if value > 0:
            return value
    except ValueError:
        pass
    raise ValueError(f'{name} deve ser um inteiro maior que zero.')


def get_llm_config():
    provider = os.getenv('LLM_PROVIDER', 'openai').strip().lower()
    if provider not in ('openai', 'ollama'):
        raise ValueError('LLM_PROVIDER deve ser openai ou ollama.')
    if provider == 'ollama':
        base_url = os.getenv('OLLAMA_BASE_URL', 'http://localhost:11434').strip().rstrip('/')
        model = os.getenv('OLLAMA_MODEL', '').strip()
        if not model:
            raise ValueError('Defina OLLAMA_MODEL com o nome exato de um modelo instalado (ollama list).')
        if not base_url.endswith('/v1'):
            base_url += '/v1'
        api_key = 'ollama'  # Required by the SDK; ignored by the local Ollama server.
    else:
        base_url = os.getenv('OPENAI_API_BASE', 'http://ia.phcnet.usp.br:8000/v1').strip().rstrip('/')
        model = os.getenv('LLM_MODEL', 'nvidia/Qwen3.6-35B-A3B-NVFP4').strip()
        api_key = os.getenv('OPENAI_API_KEY', 'fake-key-vllm-local')
    parsed = urlsplit(base_url)
    if parsed.scheme not in ('http', 'https') or not parsed.hostname:
        raise ValueError('O endereço da API deve ser uma URL HTTP ou HTTPS válida.')
    if provider == 'ollama' and parsed.path != '/v1':
        raise ValueError('OLLAMA_BASE_URL deve apontar para a raiz do Ollama ou /v1, não /api.')
    if not model:
        raise ValueError('LLM_MODEL não pode estar vazio.')
    return LLMConfig(provider, base_url, model, api_key,
                     positive_integer('LLM_MAX_TOKENS', 16384),
                     positive_integer('LLM_TIMEOUT_SECONDS', 240))
