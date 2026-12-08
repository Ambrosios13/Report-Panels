"""Tests for unified vLLM + Ollama client and dynamic model discovery."""
import asyncio
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from fastapi import UploadFile
import llm_client
import main


class LlmClientTests(unittest.TestCase):
    def test_list_ollama_models_extracts_model_metadata(self):
        fake_response = SimpleNamespace(
            models=[
                SimpleNamespace(
                    model="gemma4:26b-a4b-it-qat",
                    size=15634199946,
                    details=SimpleNamespace(parameter_size="25.2B", family="gemma4"),
                ),
                SimpleNamespace(
                    model="llama3.2:latest",
                    size=2000000000,
                    details=SimpleNamespace(parameter_size="3.2B", family="llama"),
                ),
            ]
        )
        fake_client = MagicMock()
        fake_client.list.return_value = fake_response

        with patch.object(llm_client, "OllamaClient", return_value=fake_client) as mock_cls:
            result = llm_client.list_ollama_models(host="http://localhost:11434")

        mock_cls.assert_called_once_with(host="http://localhost:11434", timeout=5.0)
        self.assertTrue(result["available"])
        self.assertEqual(result["provider"], "ollama")
        self.assertEqual(len(result["models"]), 2)
        self.assertEqual(result["models"][0]["id"], "gemma4:26b-a4b-it-qat")
        self.assertEqual(result["models"][0]["parameter_size"], "25.2B")

    def test_resolve_ollama_model_dynamically_when_unset(self):
        env = {
            "LLM_PROVIDER": "ollama",
            "OLLAMA_HOST": "http://localhost:11434",
            "OLLAMA_MODEL": "",
        }
        fake_ollama_info = {
            "provider": "ollama",
            "available": True,
            "base_url": "http://localhost:11434",
            "models": [{"id": "gemma4:26b-a4b-it-qat", "name": "gemma4:26b-a4b-it-qat"}],
            "error": None,
        }
        with patch.dict(os.environ, env, clear=False), patch.object(
            llm_client, "list_ollama_models", return_value=fake_ollama_info
        ):
            provider, model = llm_client.resolve_provider_and_model()

        self.assertEqual(provider, "ollama")
        self.assertEqual(model, "gemma4:26b-a4b-it-qat")

    def test_call_llm_routes_to_official_ollama_client(self):
        fake_chat_response = SimpleNamespace(
            message=SimpleNamespace(content='{"title": "OK", "sections": []}')
        )
        fake_client = MagicMock()
        fake_client.chat.return_value = fake_chat_response

        with patch.dict(
            os.environ,
            {"LLM_PROVIDER": "ollama", "OLLAMA_HOST": "http://localhost:11434", "OLLAMA_MODEL": "gemma4:26b-a4b-it-qat"},
            clear=False,
        ), patch.object(llm_client, "OllamaClient", return_value=fake_client):
            raw = llm_client.call_llm("sys", "usr")

        self.assertEqual(raw, '{"title": "OK", "sections": []}')
        fake_client.chat.assert_called_once()
        call_kwargs = fake_client.chat.call_args.kwargs
        self.assertEqual(call_kwargs["model"], "gemma4:26b-a4b-it-qat")
        self.assertEqual(call_kwargs["messages"][0]["role"], "system")
        self.assertEqual(call_kwargs["messages"][1]["content"], "usr")
        self.assertIs(call_kwargs["think"], False)
        self.assertGreaterEqual(call_kwargs["options"]["num_ctx"], 8192)

    def test_ollama_num_ctx_grows_with_prompt_and_respects_cap(self):
        with patch.dict(os.environ, {"OLLAMA_NUM_CTX": "", "OLLAMA_MAX_CTX": "65536"}, clear=False):
            self.assertEqual(llm_client._ollama_num_ctx("s", "u"), 16384)  # num_predict alone fills 16k
            self.assertEqual(llm_client._ollama_num_ctx("s", "x" * 90000), 65536)
            self.assertEqual(llm_client._ollama_num_ctx("s", "x" * 900000), 65536)
        with patch.dict(os.environ, {"OLLAMA_NUM_CTX": "12000"}, clear=False):
            self.assertEqual(llm_client._ollama_num_ctx("s", "x" * 900000), 12000)

    def test_process_document_passes_explicit_provider_and_model(self):
        raw = json.dumps({
            "title": "Painel Ollama",
            "layout": "executive",
            "sections": [{"type": "narrative", "content": {"text": "Resumo"}}],
        })
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(main, "PROCESSED_STORAGE", Path(directory)), patch.object(
                main, "_call_llm", return_value=raw
            ) as mock_call:
                asyncio.run(
                    main.process_document(
                        UploadFile(filename="teste.txt", file=io.BytesIO(b"Conteudo")),
                        provider="ollama",
                        model="gemma4:26b-a4b-it-qat",
                    )
                )
        mock_call.assert_called_once()
        self.assertEqual(mock_call.call_args.kwargs["provider"], "ollama")
        self.assertEqual(mock_call.call_args.kwargs["model"], "gemma4:26b-a4b-it-qat")

    def test_api_llm_models_endpoint_returns_discovery(self):
        fake_discovery = {
            "configured_provider": "vllm",
            "active_provider": "vllm",
            "active_model": "test-model",
            "providers": {
                "vllm": {"provider": "vllm", "available": True, "models": [{"id": "test-model", "name": "test-model"}]},
                "ollama": {"provider": "ollama", "available": True, "models": [{"id": "gemma4:26b-a4b-it-qat", "name": "gemma4:26b-a4b-it-qat"}]},
            },
        }
        with patch.object(main, "discover_models", return_value=fake_discovery):
            res = asyncio.run(main.list_available_models())
        self.assertEqual(res["providers"]["ollama"]["models"][0]["id"], "gemma4:26b-a4b-it-qat")


if __name__ == "__main__":
    unittest.main()
