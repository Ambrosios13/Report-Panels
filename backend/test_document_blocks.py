"""Tests for deterministic block segmentation and 100% verbatim hydration."""
import asyncio
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import UploadFile
import document_blocks
import main


SAMPLE_DOC = """# Arquitetura do Sistema

Este documento descreve **integralmente** o fluxo de processamento sem alterações.

## Requisitos Obrigatórios
- Go 1.25.0 ou superior
- Python 3.10+ com venv isolado

## Métricas de Referência
| Componente | Latência | Disponibilidade |
| --- | --- | --- |
| API Gateway | 12ms | 99.9% |
| Worker | 45ms | 99.5% |

O tempo médio de resposta observado foi 12ms no gateway e 45ms no worker."""


class DocumentBlocksTests(unittest.TestCase):
    def test_semicolon_csv_preserves_decimal_values_and_becomes_table(self):
        source = 'unidade;producao_kg;custo_brl\n"Norte; A";100;"12,50"\nSul;200;0'
        headers, rows = document_blocks.parse_csv_table(source)
        self.assertEqual(headers, ['unidade', 'producao_kg', 'custo_brl'])
        self.assertEqual(rows[0]['unidade'], 'Norte; A')
        self.assertEqual(rows[0]['custo_brl'], '12,50')
        section = {'type': 'narrative', 'content': {'text': 'raw'}}
        document_blocks._hydrate_textual_section(section, [{'id': 'B1', 'kind': 'csv', 'text': source}])
        self.assertEqual(section['type'], 'table')
        self.assertEqual(section['content']['data'], rows)

    def test_segment_document_blocks_preserves_all_content(self):
        blocks = document_blocks.segment_document_blocks(SAMPLE_DOC, "spec.md")
        kinds = [b["kind"] for b in blocks]
        self.assertEqual(
            kinds,
            ["heading", "paragraph", "heading", "list", "heading", "table", "paragraph"],
        )
        reconstructed = "\n".join(b["text"] for b in blocks)
        self.assertIn("Este documento descreve **integralmente**", reconstructed)
        self.assertIn("Go 1.25.0 ou superior", reconstructed)
        self.assertIn("| API Gateway | 12ms | 99.9% |", reconstructed)

    def test_hydrate_keeps_ai_synthesis_and_attaches_cited_original(self):
        blocks = document_blocks.segment_document_blocks(SAMPLE_DOC, "spec.md")
        # The LLM summarized the text and did not cite the last paragraph (B7)
        ai_response = {
            "title": "Arquitetura",
            "layout": "analytical",
            "sections": [
                {
                    "type": "narrative",
                    "title": "Arquitetura do Sistema",
                    "source_blocks": ["B1", "B2"],
                    "content": {"text": "Resumo alterado pelo modelo."},
                    "order": 0,
                },
                {
                    "type": "list",
                    "title": "Requisitos Obrigatórios",
                    "source_blocks": ["B3", "B4"],
                    "content": {"data": [{"text": "Resumo genérico"}]},
                    "order": 1,
                },
                {
                    "type": "kpis",
                    "title": "Métricas de Referência",
                    "source_blocks": ["B5", "B6"],
                    "content": {"data": [{"label": "Latência API", "value": 12, "unit": "ms"}]},
                    "order": 2,
                },
            ],
        }

        hydrated = document_blocks.hydrate_panel_with_blocks(ai_response, blocks, SAMPLE_DOC)
        sections = hydrated["sections"]

        # The synthesis is shown; the cited original stays available for checking
        self.assertEqual(sections[0]["content"]["text"], "Resumo alterado pelo modelo.")
        self.assertIn("Este documento descreve **integralmente** o fluxo de processamento sem alterações.", sections[0]["content"]["source_text"])
        self.assertNotIn("# Arquitetura do Sistema", sections[0]["content"]["source_text"])

        self.assertEqual([item["text"] for item in sections[1]["content"]["data"]], ["Resumo genérico"])
        self.assertIn("Go 1.25.0 ou superior", sections[1]["content"]["source_text"])

        # Visual KPI section keeps KPI data AND includes exact verbatim table in source_text
        self.assertEqual(sections[2]["content"]["data"][0]["value"], 12)
        self.assertIn("| API Gateway | 12ms | 99.9% |", sections[2]["content"]["source_text"])

        # Uncited block B7 is recovered verbatim as supplementary reference
        self.assertEqual(len(sections), 4)
        self.assertIn("O tempo médio de resposta observado foi 12ms no gateway e 45ms no worker.", sections[3]["content"]["text"])
        self.assertEqual(sections[3]["role"], "referencia")
        self.assertTrue(sections[3]["supplementary"])

    def test_empty_ai_section_falls_back_to_verbatim_text(self):
        blocks = document_blocks.segment_document_blocks(SAMPLE_DOC, "spec.md")
        panel = {"title": "x", "sections": [
            {"type": "list", "source_blocks": ["B3", "B4"], "content": {"data": []}},
        ]}
        hydrated = document_blocks.hydrate_panel_with_blocks(panel, blocks, SAMPLE_DOC)
        self.assertEqual(
            [item["text"] for item in hydrated["sections"][0]["content"]["data"]],
            ["Go 1.25.0 ou superior", "Python 3.10+ com venv isolado"],
        )

    def test_heading_only_leftovers_do_not_create_sections(self):
        blocks = document_blocks.segment_document_blocks(SAMPLE_DOC, "spec.md")
        cited = [b["id"] for b in blocks if b["kind"] != "heading"]
        panel = {"title": "x", "sections": [
            {"type": "narrative", "source_blocks": cited, "content": {"text": "Síntese."}},
        ]}
        hydrated = document_blocks.hydrate_panel_with_blocks(panel, blocks, SAMPLE_DOC)
        self.assertEqual(len(hydrated["sections"]), 1)

    def test_process_document_saves_source_text_and_full_content(self):
        ai_raw = json.dumps({
            "title": "Especificação",
            "layout": "editorial",
            "sections": [
                {
                    "type": "table",
                    "title": "Métricas",
                    "source_blocks": ["B5", "B6"],
                    "content": {"headers": ["A"], "data": [{"A": "incompleto"}]},
                    "order": 0,
                }
            ],
        })
        with tempfile.TemporaryDirectory() as directory:
            with patch.object(main, "PROCESSED_STORAGE", Path(directory)), patch.object(
                main, "_call_llm", return_value=ai_raw
            ):
                result = asyncio.run(
                    main.process_document(
                        UploadFile(filename="spec.md", file=io.BytesIO(SAMPLE_DOC.encode("utf-8")))
                    )
                )

        self.assertEqual(result.panels.source_text, SAMPLE_DOC)
        # Table section should be hydrated verbatim from B6
        table_sec = result.panels.sections[0]
        self.assertEqual(table_sec.content["headers"], ["Componente", "Latência", "Disponibilidade"])
        self.assertEqual(len(table_sec.content["data"]), 2)
        self.assertEqual(table_sec.content["data"][0]["Componente"], "API Gateway")

        # All remaining uncovered blocks (B1..B4, B7) must appear in the panel sections
        combined = json.dumps(result.panels.model_dump(), ensure_ascii=False)
        self.assertIn("Este documento descreve **integralmente**", combined)
        self.assertIn("Go 1.25.0 ou superior", combined)
        self.assertIn("O tempo médio de resposta observado foi 12ms no gateway e 45ms no worker.", combined)


if __name__ == "__main__":
    unittest.main()
