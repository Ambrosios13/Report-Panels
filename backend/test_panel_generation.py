"""Checks the production generation contract without calling an external model."""
import asyncio
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi import UploadFile
import main


class PanelGenerationTests(unittest.TestCase):
    def test_new_fields_survive_real_parser_and_serialization(self):
        for layout in ('executive', 'editorial', 'analytical', 'journey'):
            data = {'title': 'Análise', 'layout': layout, 'introduction': 'Contexto',
                    'key_takeaway': 'Conclusão', 'sections': [
                        {'type': 'list', 'takeaway': 'Próximo passo',
                         'content': {'data': [{'text': 'Revisar resultados'}]}}]}
            result = main._parse_llm_response(json.dumps(data)).model_dump()
            self.assertEqual(result['layout'], layout)
            self.assertEqual(result['key_takeaway'], 'Conclusão')
            self.assertEqual(result['sections'][0]['takeaway'], 'Próximo passo')

    def test_legacy_panel_still_validates(self):
        result = main._parse_llm_response('{"title":"Legado","sections":[]}')
        self.assertEqual(result.layout, '')
        self.assertIsNone(result.key_takeaway)

    def test_prompt_marks_truncated_source(self):
        prompt = main.build_extraction_prompt('x' * 60001, 'teste.txt', {})
        self.assertIn('Somente o início', prompt)
        self.assertNotIn('x' * 60001, prompt)

    def test_upload_persists_design_and_removes_source(self):
        raw = json.dumps({'title': 'Resultado', 'layout': 'editorial',
                          'key_takeaway': 'Conclusão', 'sections': [
                              {'type': 'narrative', 'content': {'text': 'Conteúdo'}}]})
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(main, 'PROCESSED_STORAGE', Path(directory)), patch.object(main, '_call_llm', return_value=raw):
                result = asyncio.run(main.process_document(UploadFile(filename='teste.txt', file=io.BytesIO(b'Dados do documento.'))))
                files = list(Path(directory).glob('*.json'))
                # Só o texto extraído é mantido (para o modo edição); o upload original é apagado.
                self.assertEqual(sorted(p.name for p in Path(directory).iterdir()), sorted([f'{result.document_id}.json', f'{result.document_id}.source.txt']))
                self.assertEqual(len(files), 1)
                saved = json.loads(files[0].read_text(encoding='utf-8'))
                self.assertEqual(saved['panels']['layout'], saved['panels']['design']['layout'])
                self.assertEqual(saved['panels']['theme']['name'], saved['panels']['design']['theme'])
                self.assertTrue(saved['panels']['design']['edition'])
                self.assertEqual(saved['document_id'], result.document_id)

    def test_same_document_gets_new_identity_and_reopening_keeps_it(self):
        raw = json.dumps({'title': 'Mesmo documento', 'layout': 'executive',
                          'sections': [{'type': 'narrative', 'content': {'text': 'Fato preservado.'}}]})
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(main, 'PROCESSED_STORAGE', Path(directory)), patch.object(main, '_call_llm', return_value=raw):
                results = [asyncio.run(main.process_document(UploadFile(filename='teste.txt', file=io.BytesIO(b'Mesmo conteudo.')))) for _ in range(2)]
                self.assertNotEqual(results[0].panels.design['family'], results[1].panels.design['family'])
                self.assertNotEqual(results[0].panels.layout, results[1].panels.layout)
                self.assertEqual(results[0].panels.sections, results[1].panels.sections)
                recovered = asyncio.run(main.get_document_result(results[0].document_id))
                self.assertEqual(recovered['panels']['design'], results[0].panels.design)


if __name__ == '__main__':
    unittest.main()
