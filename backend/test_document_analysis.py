import asyncio
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi import UploadFile
import main
from document_analysis import extract_findings


class AnalysisTests(unittest.TestCase):
    def test_rejects_invented_quotations(self):
        def invoke(*args):
            return json.dumps({'findings': [{'title': 'Receita', 'observation': 'Cresceu', 'importance': 'Resultado', 'quote': 'Uma citação que não existe'}]})
        with self.assertRaises(ValueError):
            extract_findings('O documento não contém esses dados.', 'fonte.txt', invoke)

    def test_visits_end_of_long_document_and_keeps_source(self):
        text = 'a' * 15000 + 'Resultado final documentado: 123 unidades.'
        seen = []
        def invoke(system, prompt):
            seen.append(prompt)
            quote = 'Resultado final documentado: 123 unidades.' if '123 unidades' in prompt else 'a' * 20
            return json.dumps({'findings': [{'title': 'Resultado', 'observation': 'Fato', 'importance': 'Contexto', 'quote': quote, 'priority': 1}]})
        result = extract_findings(text, 'fonte.txt', invoke)
        self.assertEqual(len(seen), 2)
        self.assertTrue(any('123 unidades' in item['quote'] for item in result))
        self.assertTrue(all(item['source'] == 'fonte.txt' for item in result))

    def run_batch(self, mode, invalid=False):
        files = [UploadFile(filename='a.txt', file=io.BytesIO(b'Producao registrada: 100 unidades.')),
                 UploadFile(filename='b.exe' if invalid else 'b.txt', file=io.BytesIO(b'Producao registrada: 200 unidades.'))]
        def llm(system, prompt, **kwargs):
            if 'TRECHO:' in prompt:
                quote = prompt.split('TRECHO:\n')[1]
                return json.dumps({'findings': [{'title': quote, 'observation': quote, 'importance': 'Volume informado', 'quote': quote, 'priority': 1}]})
            return json.dumps({'title': 'Resultados da produção', 'sections': [{'type': 'narrative', 'content': {'text': 'Volumes por fonte.'}}]})
        with tempfile.TemporaryDirectory() as folder, patch.object(main, 'PROCESSED_STORAGE', Path(folder)), patch.object(main, 'call_llm', side_effect=llm):
            result = asyncio.run(main.process_batch(files, mode, None, None))
            saved = list(Path(folder).glob('*.json'))
            self.assertEqual(len(saved), len(result['results']))
            return result

    def test_combined_keeps_both_sources_and_evidence(self):
        result = self.run_batch('combined')
        self.assertEqual(len(result['results']), 1)
        panel = result['results'][0]['panels']
        self.assertEqual({item['source'] for item in panel['findings']}, {'a.txt', 'b.txt'})
        self.assertEqual(len(panel['metadata']['sources']), 2)
        self.assertIn('200 unidades', panel['source_text'])

    def test_separate_creates_independent_saved_panels(self):
        result = self.run_batch('separate')
        self.assertEqual(len(result['results']), 2)
        self.assertNotEqual(result['results'][0]['document_id'], result['results'][1]['document_id'])

    def test_partial_failure_keeps_success_in_separate_mode(self):
        result = self.run_batch('separate', invalid=True)
        self.assertEqual(len(result['results']), 1)
        self.assertEqual(result['errors'][0]['filename'], 'b.exe')

    def test_combined_does_not_silently_omit_failed_source(self):
        result = self.run_batch('combined', invalid=True)
        self.assertEqual(result['results'], [])
        self.assertEqual(len(result['errors']), 1)
