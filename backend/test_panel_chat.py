import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
import main


class PanelChatTests(unittest.TestCase):
    def run_chat(self, updated):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'abc12345.json'
            original = {'panels': {'title': 'Original', 'source_text': 'Dados originais', 'sections': []}}
            path.write_text(json.dumps(original), encoding='utf-8')
            with patch.object(main, 'PROCESSED_STORAGE', Path(directory)), patch.object(
                main, 'call_llm', return_value=json.dumps({'reply': 'Pronto', 'updated_panels': updated})
            ):
                try:
                    result = asyncio.run(main.chat_with_panel('abc12345', main.PanelChatRequest(message='Mova o bloco')))
                except HTTPException:
                    self.assertEqual(json.loads(path.read_text(encoding='utf-8')), original)
                    raise
            return result, json.loads(path.read_text(encoding='utf-8'))

    def test_edit_persists_position_and_preserves_source(self):
        result, saved = self.run_chat({'title': 'Novo', 'sections': [
            {'type': 'narrative', 'position': 'bottom-right', 'content': {'text': 'Dados originais'}}
        ]})
        self.assertTrue(result['updated'])
        self.assertEqual(saved['panels']['source_text'], 'Dados originais')
        self.assertEqual(saved['panels']['sections'][0]['position'], 'bottom-right')

    def test_question_does_not_change_saved_panel(self):
        result, saved = self.run_chat(None)
        self.assertFalse(result['updated'])
        self.assertEqual(saved['panels']['title'], 'Original')

    def test_translation_rewrites_visible_texts_and_persists(self):
        panel = {'title': 'Prorrogação do estágio', 'source_text': 'Texto original', 'sections': [
            {'type': 'list', 'role': 'sintese', 'title': 'Síntese', 'takeaway': 'Vigência ampliada.',
             'source_blocks': ['B1'], 'content': {'data': [{'text': 'Prazo de 12 meses.'}], 'source_text': 'Original B1'}},
            {'type': 'table', 'role': 'contexto', 'title': 'Partes',
             'content': {'headers': ['Campo', 'Valor'], 'data': [{'Campo': 'Empresa', 'Valor': 'Fundação'}]}},
            {'type': 'kpis', 'title': 'Números', 'content': {'data': [{'label': 'Duração', 'value': 12, 'unit': 'meses'}]}},
        ]}
        def fake_llm(system, prompt, **kwargs):
            texts = json.loads(prompt.split('TEXTOS:\n', 1)[1])
            return 'Claro! ' + json.dumps({k: f'EN:{v}' for k, v in texts.items()})
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'abc12345.json'
            path.write_text(json.dumps({'panels': panel}), encoding='utf-8')
            with patch.object(main, 'PROCESSED_STORAGE', Path(directory)), patch.object(main, 'call_llm', side_effect=fake_llm):
                result = asyncio.run(main.chat_with_panel('abc12345', main.PanelChatRequest(message='Traduza o painel para inglês')))
            saved = json.loads(path.read_text(encoding='utf-8'))['panels']
        self.assertTrue(result['updated'])
        self.assertEqual(saved['title'], 'EN:Prorrogação do estágio')
        first, table, kpis = saved['sections']
        self.assertEqual(first['content']['data'][0]['text'], 'EN:Prazo de 12 meses.')
        self.assertEqual(first['content']['source_text'], 'Original B1')  # evidence untouched
        self.assertEqual(first['role'], 'sintese')
        self.assertEqual(saved['source_text'], 'Texto original')
        self.assertEqual(table['content']['headers'], ['EN:Campo', 'EN:Valor'])
        self.assertEqual(table['content']['data'][0], {'EN:Campo': 'EN:Empresa', 'EN:Valor': 'EN:Fundação'})
        self.assertEqual(kpis['content']['data'][0]['value'], 12)

    def test_chat_wrapper_is_found_even_with_surrounding_text(self):
        raw = 'Feito.\n```json\n' + json.dumps({'reply': 'ok', 'updated_panels': {'title': 'T', 'sections': []}}) + '\n```'
        parsed, ok = main._extract_chat_json(raw)
        self.assertTrue(ok)
        self.assertEqual(parsed['updated_panels']['title'], 'T')

    def test_invalid_edit_reports_failure_without_overwriting(self):
        with self.assertRaises(HTTPException) as error:
            self.run_chat({'title': 'Novo', 'sections': [{'type': 'narrative', 'position': 'invalid'}]})
        self.assertEqual(error.exception.status_code, 422)
