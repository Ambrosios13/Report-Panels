"""Edit chat: every request becomes concrete, validated operations on the saved panel."""
import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import main
from panel_edit import apply_operations, describe_panel


def _panel():
    return {
        'title': 'Termo de prorrogação', 'source_text': 'Original', 'theme': {'name': 'midnight'},
        'design': {'family': 'bulletin', 'layout': 'executive', 'theme': 'midnight'}, 'layout': 'executive',
        'sections': [
            {'type': 'list', 'role': 'sintese', 'title': 'Síntese', 'order': 0,
             'content': {'data': [{'text': 'Prorrogação de 12 meses.'}], 'source_text': 'B1'}},
            {'type': 'narrative', 'role': 'contexto', 'title': 'Partes', 'order': 1,
             'content': {'text': 'Fundação e estagiário.'}},
            {'type': 'timeline', 'role': 'cronologia', 'title': 'Vigência', 'order': 2,
             'content': {'data': [{'date': '19/12/2025', 'title': 'Início'}]}},
        ],
    }


def _titles(panel):
    return [s['title'] for s in sorted(panel['sections'], key=lambda s: s['order'])]


class OperationTests(unittest.TestCase):
    def test_move_by_number_and_title(self):
        panel, applied, errors = apply_operations(_panel(), [
            {'op': 'move_section', 'section': 3, 'to': 'first'},
            {'op': 'move_section', 'section': 'partes', 'after': 'Vigência'},
        ])
        self.assertEqual(errors, [])
        self.assertEqual(_titles(panel), ['Vigência', 'Partes', 'Síntese'])

    def test_change_type_and_content_keeps_evidence(self):
        panel, applied, _ = apply_operations(_panel(), [{'op': 'update_section', 'section': 1, 'changes': {
            'type': 'table', 'size': 'full',
            'content': {'headers': ['Ponto'], 'data': [{'Ponto': 'Prorrogação de 12 meses.'}]}}}])
        section = panel['sections'][0]
        self.assertEqual(section['type'], 'table')
        self.assertEqual(section['size'], 'full')
        self.assertEqual(section['content']['source_text'], 'B1')

    def test_add_remove_and_theme_family(self):
        panel, applied, errors = apply_operations(_panel(), [
            {'op': 'add_section', 'after': 1, 'section': {'type': 'kpis', 'title': 'Números',
                                                         'content': {'data': [{'label': 'Duração', 'value': 12, 'unit': 'meses'}]}}},
            {'op': 'remove_section', 'section': 'Partes'},
            {'op': 'set_theme', 'name': 'corporate-clean'},
            {'op': 'set_design', 'key': 'family', 'value': 'journal'},
        ])
        self.assertEqual(errors, [])
        self.assertEqual(_titles(panel), ['Síntese', 'Números', 'Vigência'])
        self.assertEqual(panel['sections'][1]['role'], 'indicadores')
        self.assertEqual(panel['theme']['name'], 'corporate-clean')
        self.assertEqual(panel['layout'], 'editorial')
        self.assertEqual(panel['design']['arc'], 'narrative')

    def test_invalid_operations_are_reported_not_applied(self):
        original = _panel()
        panel, applied, errors = apply_operations(original, [
            {'op': 'set_theme', 'name': 'inexistente'}, {'op': 'remove_section', 'section': 9},
            {'op': 'update_section', 'section': 2, 'changes': {'title': 'Partes envolvidas'}},
        ])
        self.assertEqual(len(errors), 2)
        self.assertEqual(len(applied), 1)
        self.assertEqual(panel['sections'][1]['title'], 'Partes envolvidas')
        self.assertEqual(original['sections'][1]['title'], 'Partes')  # input untouched

    def test_rewrite_scoped_to_sections(self):
        def fake(system, prompt):
            texts = json.loads(prompt.split('TEXTOS:\n', 1)[1])
            return json.dumps({k: v.upper() for k, v in texts.items()})
        panel, applied, errors = apply_operations(_panel(), [
            {'op': 'rewrite_texts', 'instruction': 'caixa alta', 'sections': [2]}], invoke=fake)
        self.assertEqual(errors, [])
        self.assertEqual(panel['sections'][1]['content']['text'], 'FUNDAÇÃO E ESTAGIÁRIO.')
        self.assertEqual(panel['sections'][0]['title'], 'Síntese')
        self.assertEqual(panel['title'], 'Termo de prorrogação')

    def test_description_numbers_sections_and_hides_evidence(self):
        view = describe_panel(_panel())
        self.assertEqual([s['n'] for s in view['sections']], [1, 2, 3])
        self.assertNotIn('source_text', json.dumps(view))


class ChatEndpointTests(unittest.TestCase):
    def run_chat(self, message, replies):
        replies = list(replies)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'abc12345.json'
            path.write_text(json.dumps({'filename': 'termo.pdf', 'panels': _panel()}), encoding='utf-8')
            with patch.object(main, 'PROCESSED_STORAGE', Path(directory)), \
                    patch.object(main, 'call_llm', side_effect=lambda *a, **k: replies.pop(0)) as llm:
                result = asyncio.run(main.chat_with_panel('abc12345', main.PanelChatRequest(message=message)))
            return result, json.loads(path.read_text(encoding='utf-8'))['panels'], llm.call_count

    def test_request_applies_operations_and_lists_changes(self):
        reply = json.dumps({'reply': 'Vigência agora abre o painel em destaque.', 'operations': [
            {'op': 'move_section', 'section': 3, 'to': 'first'},
            {'op': 'update_section', 'section': 'Vigência', 'changes': {'size': 'large'}}]})
        result, saved, calls = self.run_chat('Coloque a vigência no início com destaque', [reply])
        self.assertTrue(result['updated'])
        self.assertEqual(len(result['changes']), 2)
        self.assertEqual(_titles(saved)[0], 'Vigência')
        self.assertEqual(saved['source_text'], 'Original')

    def test_confirmation_without_operations_is_retried(self):
        empty = json.dumps({'reply': 'Claro, vou ajustar!', 'operations': []})
        real = json.dumps({'reply': 'Título ajustado.', 'operations': [
            {'op': 'set_field', 'field': 'title', 'value': 'Prorrogação do estágio até 2027'}]})
        result, saved, calls = self.run_chat('Melhore o título', [empty, real])
        self.assertEqual(calls, 2)
        self.assertTrue(result['updated'])
        self.assertEqual(saved['title'], 'Prorrogação do estágio até 2027')

    def test_question_answers_without_forcing_change(self):
        reply = json.dumps({'reply': 'A vigência termina em 17/12/2027.', 'operations': []})
        result, saved, calls = self.run_chat('Quando termina a vigência?', [reply])
        self.assertEqual(calls, 1)
        self.assertFalse(result['updated'])
        self.assertEqual(saved['title'], 'Termo de prorrogação')


if __name__ == '__main__':
    unittest.main()
