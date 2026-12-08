"""Tests for Markdown (.md / .markdown) document ingestion and metadata extraction."""
import asyncio
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import UploadFile
import main


class MarkdownSupportTests(unittest.TestCase):
    def test_extract_text_markdown_strips_base64_and_preserves_structure(self):
        md_content = (
            "---\r\n"
            "title: Relatório Trimestral\r\n"
            "author: Equipe de Dados\r\n"
            "---\r\n\r\n"
            "# Visão Geral\r\n\r\n"
            "Receita cresceu **18%**.\r\n\r\n\r\n"
            "![Gráfico](data:image/png;base64,AAAAABBBBBCCCCCDDDDD)\r\n\r\n"
            "## Indicadores\r\n"
            "- Receita: R$ 120.000\r\n"
        )
        with tempfile.TemporaryDirectory() as directory:
            md_path = Path(directory) / "relatorio.md"
            md_path.write_text(md_content, encoding="utf-8")

            extracted = main.extract_text_from_file(str(md_path), "relatorio.md")
            meta = main.extract_markdown_metadata(extracted)

        self.assertIn("# Visão Geral", extracted)
        self.assertIn("![Gráfico](imagem embutida)", extracted)
        self.assertNotIn("AAAAABBBBBCCCCCDDDDD", extracted)
        self.assertEqual(meta["format"], "markdown")
        self.assertEqual(meta["heading_count"], 2)
        self.assertEqual(meta["frontmatter_title"], "Relatório Trimestral")
        self.assertEqual(meta["frontmatter_author"], "Equipe de Dados")

    def test_extract_text_markdown_handles_cp1252_encoding(self):
        with tempfile.TemporaryDirectory() as directory:
            md_path = Path(directory) / "notas.markdown"
            md_path.write_bytes("# Resumo\n\nAção concluída com êxito.".encode("cp1252"))

            extracted = main.extract_text_from_file(str(md_path), "notas.markdown")

        self.assertIn("Ação concluída com êxito.", extracted)

    def test_process_document_accepts_md_and_markdown_extensions(self):
        raw = json.dumps({
            "title": "Resumo Markdown",
            "layout": "editorial",
            "sections": [
                {"type": "narrative", "title": "Síntese", "content": {"text": "Texto **importante**."}}
            ],
        })
        for filename in ("analise.md", "relatorio.markdown"):
            with tempfile.TemporaryDirectory() as directory:
                with patch.object(main, "PROCESSED_STORAGE", Path(directory)), patch.object(
                    main, "_call_llm", return_value=raw
                ) as mock_call:
                    result = asyncio.run(
                        main.process_document(
                            UploadFile(
                                filename=filename,
                                file=io.BytesIO(b"# Titulo\n\n## Secao\nConteudo em Markdown."),
                            )
                        )
                    )
                    prompt_sent = mock_call.call_args.args[0]
                    self.assertIn('"format": "markdown"', prompt_sent)
                    self.assertIn('"heading_count": 2', prompt_sent)
                    self.assertEqual(result.filename, filename)
                    self.assertEqual(result.panels.title, "Resumo Markdown")


if __name__ == "__main__":
    unittest.main()
