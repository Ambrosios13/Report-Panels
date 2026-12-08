"""Tests for history listing, retrieval, ordering, and deletion endpoints."""
import asyncio
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
import main


class HistoryApiTests(unittest.TestCase):
    def test_list_documents_sorts_newest_first_and_ignores_parse_debug(self):
        with tempfile.TemporaryDirectory() as directory:
            storage = Path(directory)
            (storage / "parse_debug.json").write_text('{"raw_text_length": 10}', encoding="utf-8")
            (storage / "aaaa1111.json").write_text(
                json.dumps({
                    "status": "success",
                    "document_id": "aaaa1111",
                    "filename": "antigo.md",
                    "processed_at": "2026-12-01T10:00:00",
                    "panels": {
                        "title": "Painel Antigo",
                        "layout": "editorial",
                        "theme": {"name": "mono"},
                        "sections": [{"type": "narrative", "content": {"text": "A"}}],
                    },
                }),
                encoding="utf-8",
            )
            (storage / "zzzz9999.json").write_text(
                json.dumps({
                    "status": "success",
                    "document_id": "zzzz9999",
                    "filename": "novo.md",
                    "processed_at": "2026-12-05T15:00:00",
                    "panels": {
                        "title": "Painel Novo",
                        "layout": "analytical",
                        "theme": {"name": "midnight"},
                        "sections": [
                            {"type": "kpis", "content": {"data": []}},
                            {"type": "narrative", "content": {"text": "B"}},
                        ],
                    },
                }),
                encoding="utf-8",
            )

            with patch.object(main, "PROCESSED_STORAGE", storage):
                listing = asyncio.run(main.list_documents())

        self.assertEqual(listing["total"], 2)
        self.assertEqual([d["document_id"] for d in listing["documents"]], ["zzzz9999", "aaaa1111"])
        self.assertEqual(listing["documents"][0]["title"], "Painel Novo")
        self.assertEqual(listing["documents"][0]["sections_count"], 2)
        self.assertEqual(listing["documents"][0]["theme"], "midnight")

    def test_delete_document_removes_file_and_rejects_invalid_ids(self):
        with tempfile.TemporaryDirectory() as directory:
            storage = Path(directory)
            target = storage / "abc12345.json"
            target.write_text('{"document_id": "abc12345", "panels": {"title": "T", "sections": []}}', encoding="utf-8")

            with patch.object(main, "PROCESSED_STORAGE", storage):
                res = asyncio.run(main.delete_document_result("abc12345"))
                self.assertEqual(res["status"], "deleted")
                self.assertFalse(target.exists())

                with self.assertRaises(HTTPException) as ctx404:
                    asyncio.run(main.delete_document_result("abc12345"))
                self.assertEqual(ctx404.exception.status_code, 404)

                with self.assertRaises(HTTPException) as ctx400:
                    asyncio.run(main.get_document_result("../secret"))
                self.assertEqual(ctx400.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main()

