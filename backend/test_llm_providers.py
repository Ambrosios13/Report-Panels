"""Exercise the real OpenAI SDK over an in-memory HTTP transport; no model required."""
import asyncio
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi import UploadFile
import main
from llm_config import get_llm_config


class ProviderTests(unittest.TestCase):
    def setUp(self):
        self.environment = patch.dict(os.environ, {}, clear=True)
        self.environment.start()
        self.addCleanup(self.environment.stop)

    def ollama(self):
        os.environ.update(LLM_PROVIDER='ollama', OLLAMA_MODEL='local-model:8b')

    def client_patch(self, handler):
        original = main._create_llm_client
        def factory(config, timeout=None):
            return original(config, timeout=timeout, transport=httpx.MockTransport(handler))
        return patch.object(main, '_create_llm_client', side_effect=factory)

    def test_real_client_initializes_without_network_or_legacy_proxy_arguments(self):
        self.ollama()
        with main._create_llm_client(get_llm_config()) as client:
            self.assertEqual(str(client.base_url), 'http://localhost:11434/v1/')

    @staticmethod
    def completion(content='{"title":"Painel","sections":[]}', finish='stop'):
        return httpx.Response(200, json={'id': 'test', 'object': 'chat.completion', 'created': 0,
            'model': 'local-model:8b', 'choices': [{'index': 0, 'finish_reason': finish,
                'message': {'role': 'assistant', 'content': content}}]})

    def test_existing_configuration_stays_default(self):
        config = get_llm_config()
        self.assertEqual(config.provider, 'openai')
        self.assertEqual(config.model, 'nvidia/Qwen3.6-35B-A3B-NVFP4')
        os.environ.update(OPENAI_API_BASE='http://server.test/v1/', LLM_MODEL='custom', OPENAI_API_KEY='secret')
        config = get_llm_config()
        self.assertEqual(config.base_url, 'http://server.test/v1')
        self.assertEqual(config.model, 'custom')
        self.assertNotIn('secret', repr(config))

    def test_ollama_ignores_existing_remote_settings(self):
        self.ollama()
        os.environ.update(LLM_MODEL='remote-model', OPENAI_API_BASE='http://remote.test/v1', OPENAI_API_KEY='remote-secret')
        for url in ('http://localhost:11434', 'http://localhost:11434/', 'http://localhost:11434/v1/'):
            os.environ['OLLAMA_BASE_URL'] = url
            config = get_llm_config()
            self.assertEqual(config.base_url, 'http://localhost:11434/v1')
            self.assertEqual(config.model, 'local-model:8b')
            self.assertEqual(config.api_key, 'ollama')

    def test_invalid_settings_fail_clearly(self):
        for env, message in [({'LLM_PROVIDER': 'invalid'}, 'LLM_PROVIDER'),
                             ({'LLM_PROVIDER': 'ollama'}, 'OLLAMA_MODEL'),
                             ({'LLM_MAX_TOKENS': '0'}, 'LLM_MAX_TOKENS'),
                             ({'LLM_TIMEOUT_SECONDS': 'bad'}, 'LLM_TIMEOUT_SECONDS'),
                             ({'LLM_PROVIDER': 'ollama', 'OLLAMA_MODEL': 'a', 'OLLAMA_BASE_URL': 'http://localhost:11434/api'}, 'OLLAMA_BASE_URL')]:
            with self.subTest(env=env), patch.dict(os.environ, env, clear=True):
                with self.assertRaisesRegex(ValueError, message):
                    get_llm_config()

    def test_both_providers_send_correct_url_model_messages_and_limits(self):
        for provider, url, model in [('openai', 'http://server.test/v1/chat/completions', 'remote'),
                                     ('ollama', 'http://localhost:11434/v1/chat/completions', 'local-model:8b')]:
            with self.subTest(provider=provider), patch.dict(os.environ, {
                    'LLM_PROVIDER': provider, 'OPENAI_API_BASE': 'http://server.test/v1',
                    'LLM_MODEL': 'remote', 'OLLAMA_MODEL': 'local-model:8b',
                    'LLM_MAX_TOKENS': '2048', 'LLM_TIMEOUT_SECONDS': '30'}, clear=True):
                def handler(request):
                    self.assertEqual(str(request.url), url)
                    payload = json.loads(request.content)
                    self.assertEqual(payload['model'], model)
                    self.assertEqual(payload['max_tokens'], 2048)
                    self.assertEqual(payload['messages'][0]['content'], main.SYSTEM_PROMPT)
                    self.assertEqual(payload['messages'][1]['content'], 'documento')
                    self.assertEqual(request.extensions['timeout']['read'], 30)
                    return self.completion()
                with self.client_patch(handler):
                    self.assertEqual(json.loads(main._call_llm('documento'))['title'], 'Painel')

    def test_health_reports_missing_model_and_latest_alias(self):
        self.ollama()
        os.environ['OLLAMA_MODEL'] = 'local-model'
        for names, expected in [(['local-model:latest'], 'healthy'), (['other:8b'], 'degraded')]:
            def handler(request):
                self.assertEqual(request.method, 'GET')
                self.assertEqual(request.url.path, '/v1/models')
                return httpx.Response(200, json={'object': 'list', 'data': [
                    {'id': name, 'object': 'model', 'created': 0, 'owned_by': 'library'} for name in names]})
            with self.client_patch(handler):
                health = asyncio.run(main.health_check())
                self.assertEqual(health['status'], expected)
                self.assertEqual(health['provider'], 'ollama')
                self.assertEqual(health['model_available'], expected == 'healthy')

    def test_connection_timeout_and_missing_model_messages(self):
        self.ollama()
        for failure, message in [('connection', 'ollama serve'), ('timeout', 'LLM_TIMEOUT_SECONDS'), ('missing', 'ollama list')]:
            def handler(request):
                if failure == 'connection':
                    raise httpx.ConnectError('offline', request=request)
                if failure == 'timeout':
                    raise httpx.ReadTimeout('slow', request=request)
                return httpx.Response(404, json={'error': {'message': 'missing model', 'type': 'not_found'}})
            with self.subTest(failure=failure), self.client_patch(handler):
                with self.assertRaisesRegex(ValueError, message):
                    main._call_llm('documento')

    def test_empty_response_retries_and_truncation_is_explicit(self):
        self.ollama()
        calls = []
        def handler(request):
            calls.append(request)
            return self.completion('' if len(calls) == 1 else '{"title":"Recuperado"}')
        with self.client_patch(handler):
            self.assertIn('Recuperado', main._call_llm('documento'))
            self.assertEqual(len(calls), 2)
        with self.client_patch(lambda request: self.completion('{', 'length')):
            with self.assertRaisesRegex(ValueError, 'truncada'):
                main._call_llm('documento')

    def test_ollama_upload_keeps_panel_pipeline_and_saved_identity(self):
        self.ollama()
        with tempfile.TemporaryDirectory() as directory, patch.object(main, 'PROCESSED_STORAGE', Path(directory)):
            with self.client_patch(lambda request: self.completion()):
                result = asyncio.run(main.process_document(UploadFile(filename='teste.txt', file=io.BytesIO(b'Texto local.'))))
            self.assertEqual(result.panels.title, 'Painel')
            saved = asyncio.run(main.get_document_result(result.document_id))
            self.assertEqual(saved['panels']['design'], result.panels.design)
            self.assertEqual(len(list(Path(directory).iterdir())), 1)


if __name__ == '__main__':
    unittest.main()
