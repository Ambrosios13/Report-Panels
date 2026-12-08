"""
Deterministic document segmentation and verbatim panel hydration.

The AI writes a categorical synthesis of each section; the verbatim blocks it
cites are attached as `content.source_text` so every claim can be checked.
Data blocks (tables, CSV) are always rendered from the source, and blocks the
AI did not cite are recovered as supplementary reference sections, so no
information is lost. Sections the AI left empty fall back to verbatim text.
"""

import csv
import io
import re
from typing import Any, Dict, List, Optional, Tuple


TEXTUAL_SECTION_TYPES = {"narrative", "list", "table", "quote"}
VISUAL_SECTION_TYPES = {
    "kpis",
    "charts",
    "pie",
    "comparison",
    "timeline",
    "scorecard",
    "stats",
    "gauge",
    "funnel",
    "pyramid",
    "radar",
    "matrix",
}

_TABLE_SEP_RE = re.compile(r'^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{0,}:?\s*\|?\s*$')
_HEADING_RE = re.compile(r'^\s{0,3}(#{1,6})\s+(.+?)\s*$')
_LIST_ITEM_RE = re.compile(r'^\s*(?:[-*+•]|\d+[.)])\s+(.+)$')
_QUOTE_LINE_RE = re.compile(r'^\s*>\s?(.*)$')


def _is_fence_start(line: str) -> Optional[str]:
    stripped = line.lstrip()
    if stripped.startswith("```"):
        return "```"
    if stripped.startswith("~~~"):
        return "~~~"
    return None


def _is_table_header_at(lines: List[str], idx: int) -> bool:
    if idx + 1 >= len(lines):
        return False
    return "|" in lines[idx] and bool(_TABLE_SEP_RE.match(lines[idx + 1]))


def segment_document_blocks(text: str, filename: str = "") -> List[Dict[str, str]]:
    """
    Split a document into numbered verbatim blocks (`B1`, `B2`, ...) preserving
    every line of content without paraphrasing or truncating.
    """
    if not text or not text.strip():
        return []

    normalized = text.replace("\r\n", "\n").replace("\r", "\n")

    # Handle pure CSV files cleanly by splitting into a table block (or chunks if very large)
    if filename.lower().endswith(".csv"):
        non_empty = [line for line in normalized.split("\n") if line.strip()]
        if non_empty:
            header = non_empty[0]
            rows = non_empty[1:]
            if len(rows) <= 60:
                return [{"id": "B1", "kind": "csv", "text": "\n".join(non_empty)}]
            blocks: List[Dict[str, str]] = []
            chunk_size = 50
            for start in range(0, len(rows), chunk_size):
                chunk = [header, *rows[start:start + chunk_size]]
                blocks.append({
                    "id": f"B{len(blocks) + 1}",
                    "kind": "csv",
                    "text": "\n".join(chunk),
                })
            return blocks

    lines = normalized.split("\n")
    raw_blocks: List[Tuple[str, str]] = []
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]
        if not line.strip():
            i += 1
            continue

        # 1. Fenced code block
        fence = _is_fence_start(line)
        if fence:
            buf = [line]
            i += 1
            while i < n:
                buf.append(lines[i])
                if lines[i].lstrip().startswith(fence):
                    i += 1
                    break
                i += 1
            raw_blocks.append(("code", "\n".join(buf)))
            continue

        # 2. Markdown heading (single line block)
        if _HEADING_RE.match(line):
            raw_blocks.append(("heading", line))
            i += 1
            continue

        # 3. Markdown pipe table
        if _is_table_header_at(lines, i):
            buf = [lines[i], lines[i + 1]]
            i += 2
            while i < n and lines[i].strip() and "|" in lines[i]:
                buf.append(lines[i])
                i += 1
            raw_blocks.append(("table", "\n".join(buf)))
            continue

        # 4. Blockquote
        if _QUOTE_LINE_RE.match(line):
            buf = [line]
            i += 1
            while i < n and _QUOTE_LINE_RE.match(lines[i]):
                buf.append(lines[i])
                i += 1
            raw_blocks.append(("quote", "\n".join(buf)))
            continue

        # 5. List block (bullets / numbered items + indented continuations)
        if _LIST_ITEM_RE.match(line):
            buf = [line]
            i += 1
            while i < n and lines[i].strip():
                if (
                    _LIST_ITEM_RE.match(lines[i])
                    or lines[i].startswith("  ")
                    or lines[i].startswith("\t")
                ):
                    buf.append(lines[i])
                    i += 1
                else:
                    break
            raw_blocks.append(("list", "\n".join(buf)))
            continue

        # 6. Paragraph / general text block (stop on blank line or special block boundary)
        buf = [line]
        i += 1
        while i < n and lines[i].strip():
            nxt = lines[i]
            if (
                _is_fence_start(nxt)
                or _HEADING_RE.match(nxt)
                or _is_table_header_at(lines, i)
                or _QUOTE_LINE_RE.match(nxt)
                or _LIST_ITEM_RE.match(nxt)
            ):
                break
            buf.append(nxt)
            i += 1
        raw_blocks.append(("paragraph", "\n".join(buf)))

    return [
        {"id": f"B{idx}", "kind": kind, "text": content}
        for idx, (kind, content) in enumerate(raw_blocks, start=1)
    ]


def format_blocks_for_prompt(blocks: List[Dict[str, str]]) -> str:
    """Render every numbered block verbatim for the LLM architect prompt."""
    parts = [f"[{block['id']} | {block['kind']}]\n{block['text']}" for block in blocks]
    return "\n\n".join(parts)


def parse_markdown_table(block_text: str) -> Optional[Tuple[List[str], List[Dict[str, str]]]]:
    """Parse a Markdown pipe table into exact headers and row dicts without altering values."""
    lines = [line.strip() for line in block_text.strip().splitlines() if line.strip()]
    if len(lines) < 2 or not _TABLE_SEP_RE.match(lines[1]):
        return None

    def _split_row(row_line: str) -> List[str]:
        trimmed = row_line.strip()
        if trimmed.startswith("|"):
            trimmed = trimmed[1:]
        if trimmed.endswith("|"):
            trimmed = trimmed[:-1]
        return [cell.strip() for cell in trimmed.split("|")]

    headers = _split_row(lines[0])
    if not headers:
        return None

    rows: List[Dict[str, str]] = []
    for raw_row in lines[2:]:
        cells = _split_row(raw_row)
        row_dict = {
            headers[idx]: cells[idx] if idx < len(cells) else ""
            for idx in range(len(headers))
        }
        rows.append(row_dict)

    return headers, rows


def parse_csv_table(block_text: str) -> Optional[Tuple[List[str], List[Dict[str, str]]]]:
    """Parse a CSV block into headers and row dicts without altering cell values."""
    try:
        sample = block_text.strip().lstrip('\ufeff')
        dialect = csv.Sniffer().sniff(sample, delimiters=',;\t')
        reader = list(csv.reader(io.StringIO(sample), dialect))
    except Exception:
        return None
    if len(reader) < 2 or len(reader[0]) < 2 or any(len(row) != len(reader[0]) for row in reader if row):
        return None

    headers = [h.strip() or f"Coluna {idx + 1}" for idx, h in enumerate(reader[0])]
    rows = [
        {
            headers[idx]: row[idx] if idx < len(row) else ""
            for idx in range(len(headers))
        }
        for row in reader[1:]
        if any(cell.strip() for cell in row)
    ]
    return headers, rows


def parse_list_items(block_text: str) -> List[str]:
    """Extract verbatim items from a bullet or numbered list block."""
    items: List[str] = []
    for line in block_text.splitlines():
        match = _LIST_ITEM_RE.match(line)
        if match:
            items.append(match.group(1).strip())
        elif items and line.strip():
            items[-1] = f"{items[-1]}\n{line.strip()}"
    return items


def _heading_text(block_text: str) -> str:
    match = _HEADING_RE.match(block_text.strip())
    return match.group(2).strip() if match else block_text.strip()


def _is_redundant_section_heading(block: Dict[str, str], section_title: Optional[str]) -> bool:
    if block["kind"] != "heading" or not section_title:
        return False
    return _heading_text(block["text"]).casefold() == section_title.strip().casefold()


def _has_synthesis(sec_type: str, content: Dict[str, Any]) -> bool:
    """True when the AI wrote its own text for a prose/list/quote section."""
    if sec_type in ("narrative", "quote"):
        text = content.get("text")
        return isinstance(text, str) and bool(text.strip())
    if sec_type == "list":
        items = content.get("data") or content.get("items")
        return isinstance(items, list) and any(
            (isinstance(item, str) and item.strip())
            or (isinstance(item, dict) and str(item.get("text") or item.get("label") or "").strip())
            for item in items
        )
    return False


def _hydrate_textual_section(
    section: Dict[str, Any],
    section_blocks: List[Dict[str, str]],
) -> None:
    """Populate a textual/table/list/quote section strictly from its verbatim blocks."""
    sec_type = section.get("type", "narrative")
    content = dict(section.get("content") or {})
    title = section.get("title")

    # A referenced spreadsheet is structured data even if the model chose prose.
    if sec_type == 'narrative' and section_blocks and all(b['kind'] == 'csv' for b in section_blocks):
        tables = [parse_csv_table(b['text']) for b in section_blocks]
        if all(tables) and all(table[0] == tables[0][0] for table in tables):
            section.update(type='table', size='full', colspan=2)
            section['content'] = {'headers': tables[0][0], 'data': [row for table in tables for row in table[1]]}
            return

    if _has_synthesis(sec_type, content):
        evidence = [b["text"] for b in section_blocks if not _is_redundant_section_heading(b, title)]
        if evidence:
            content["source_text"] = "\n\n".join(evidence)
        section["content"] = content
        return

    if sec_type == "narrative":
        content["text"] = "\n\n".join(b["text"] for b in section_blocks)
        section["content"] = content
        return

    if sec_type == "quote":
        quote_lines: List[str] = []
        for b in section_blocks:
            if _is_redundant_section_heading(b, title):
                continue
            if b["kind"] == "quote":
                cleaned = "\n".join(
                    _QUOTE_LINE_RE.sub(r"\1", ln) for ln in b["text"].splitlines()
                )
                quote_lines.append(cleaned)
            else:
                quote_lines.append(b["text"])
        content["text"] = "\n\n".join(quote_lines) if quote_lines else "\n\n".join(
            b["text"] for b in section_blocks
        )
        section["content"] = content
        return

    if sec_type == "list":
        items: List[Dict[str, str]] = []
        intro_parts: List[str] = []
        for b in section_blocks:
            if _is_redundant_section_heading(b, title) and len(section_blocks) > 1:
                continue
            if b["kind"] == "list":
                for item in parse_list_items(b["text"]):
                    items.append({"text": item})
            else:
                intro_parts.append(b["text"])

        if items:
            content["data"] = items
            if intro_parts:
                content["intro"] = "\n\n".join(intro_parts)
            content.pop("text", None)
        else:
            # No list items present in referenced blocks: preserve full text cleanly
            section["type"] = "narrative"
            content["text"] = "\n\n".join(b["text"] for b in section_blocks)
            content.pop("data", None)
        section["content"] = content
        return

    if sec_type == "table":
        table_blocks = [b for b in section_blocks if b["kind"] in ("table", "csv")]
        other_blocks = [
            b for b in section_blocks
            if b["kind"] not in ("table", "csv")
            and not (_is_redundant_section_heading(b, title) and table_blocks)
        ]

        if len(table_blocks) == 1:
            parsed = (
                parse_csv_table(table_blocks[0]["text"])
                if table_blocks[0]["kind"] == "csv"
                else parse_markdown_table(table_blocks[0]["text"])
            )
            if parsed:
                headers, rows = parsed
                content["headers"] = headers
                content["data"] = rows
                if other_blocks:
                    content["intro"] = "\n\n".join(b["text"] for b in other_blocks)
                section["content"] = content
                return

        if not content.get("data"):
            # Fallback to narrative when no structured table data can be parsed
            section["type"] = "narrative"
            content["text"] = "\n\n".join(b["text"] for b in section_blocks)
        elif other_blocks or len(table_blocks) > 1:
            extra = other_blocks + table_blocks[1:]
            content["source_text"] = "\n\n".join(b["text"] for b in extra)
        section["content"] = content


def _build_section_from_blocks(
    group_blocks: List[Dict[str, str]],
    order: int,
) -> Dict[str, Any]:
    """Create a clean visual section from uncovered verbatim document blocks."""
    title: Optional[str] = None
    body_blocks = list(group_blocks)

    if body_blocks and body_blocks[0]["kind"] == "heading":
        title = _heading_text(body_blocks[0]["text"])
        if len(body_blocks) > 1:
            body_blocks = body_blocks[1:]

    if len(body_blocks) == 1:
        b = body_blocks[0]
        if b["kind"] in ("table", "csv"):
            parsed = (
                parse_csv_table(b["text"])
                if b["kind"] == "csv"
                else parse_markdown_table(b["text"])
            )
            if parsed:
                headers, rows = parsed
                return {
                    "type": "table",
                    "title": title or "Tabela do Documento",
                    "content": {"headers": headers, "data": rows},
                    "size": "full",
                    "colspan": 2,
                    "order": order,
                    "source_blocks": [gb["id"] for gb in group_blocks],
                }
        if b["kind"] == "list":
            items = [{"text": item} for item in parse_list_items(b["text"])]
            if items:
                return {
                    "type": "list",
                    "title": title or "Itens do Documento",
                    "content": {"data": items},
                    "size": "large",
                    "colspan": 1,
                    "order": order,
                    "source_blocks": [gb["id"] for gb in group_blocks],
                }
        if b["kind"] == "quote":
            cleaned = "\n".join(
                _QUOTE_LINE_RE.sub(r"\1", ln) for ln in b["text"].splitlines()
            )
            return {
                "type": "quote",
                "title": title,
                "content": {"text": cleaned},
                "size": "normal",
                "colspan": 1,
                "order": order,
                "source_blocks": [gb["id"] for gb in group_blocks],
            }

    return {
        "type": "narrative",
        "title": title or "Conteúdo do Documento",
        "content": {"text": "\n\n".join(b["text"] for b in group_blocks)},
        "size": "large" if len("\n\n".join(b["text"] for b in group_blocks)) > 400 else "normal",
        "colspan": 2 if len(group_blocks) > 2 else 1,
        "order": order,
        "source_blocks": [gb["id"] for gb in group_blocks],
    }


def _group_uncovered_blocks(missing_blocks: List[Dict[str, str]]) -> List[List[Dict[str, str]]]:
    """Group uncovered blocks logically by heading or structural type."""
    groups: List[List[Dict[str, str]]] = []
    current: List[Dict[str, str]] = []

    for block in missing_blocks:
        if block["kind"] == "heading":
            if current:
                groups.append(current)
            current = [block]
            continue

        if block["kind"] in ("table", "csv", "list", "quote"):
            if current and len(current) == 1 and current[0]["kind"] == "heading":
                current.append(block)
                groups.append(current)
                current = []
            else:
                if current:
                    groups.append(current)
                groups.append([block])
                current = []
            continue

        current.append(block)

    if current:
        groups.append(current)
    return groups


def hydrate_panel_with_blocks(
    panels_dict: Dict[str, Any],
    blocks: List[Dict[str, str]],
    document_text: str,
) -> Dict[str, Any]:
    """
    Hydrate AI-structured sections with exact verbatim source blocks and
    guarantee 100% of the document's blocks are present without alteration.
    """
    if not isinstance(panels_dict, dict):
        return panels_dict

    panels_dict["source_text"] = document_text

    if not blocks:
        return panels_dict

    block_map = {b["id"]: b for b in blocks}
    sections = list(panels_dict.get("sections") or [])
    rendered_verbatim_ids = set()
    section_block_refs: List[Tuple[int, List[str]]] = []

    # Pass 1: Hydrate textual/table/list/quote sections directly from source_blocks
    for idx, section in enumerate(sections):
        raw_ids = section.get("source_blocks") or []
        valid_ids = [bid for bid in raw_ids if bid in block_map]
        section_block_refs.append((idx, valid_ids))

        if not valid_ids:
            continue

        sec_blocks = [block_map[bid] for bid in valid_ids]
        sec_type = section.get("type", "narrative")

        if sec_type in TEXTUAL_SECTION_TYPES:
            _hydrate_textual_section(section, sec_blocks)
            rendered_verbatim_ids.update(valid_ids)

    # Pass 2: For visual sections (charts, KPIs, etc.), attach verbatim source_text
    # for any referenced blocks that aren't already rendered verbatim elsewhere.
    for idx, valid_ids in section_block_refs:
        if not valid_ids:
            continue
        section = sections[idx]
        if section.get("type") in TEXTUAL_SECTION_TYPES:
            continue

        unrendered = [bid for bid in valid_ids if bid not in rendered_verbatim_ids]
        if unrendered:
            title = section.get("title")
            parts = [
                block_map[bid]["text"]
                for bid in unrendered
                if not (_is_redundant_section_heading(block_map[bid], title) and len(unrendered) > 1)
            ]
            if parts:
                content = dict(section.get("content") or {})
                content["source_text"] = "\n\n".join(parts)
                section["content"] = content
            rendered_verbatim_ids.update(unrendered)

    # Pass 3: Completeness sweep — ensure every single block of the document is rendered.
    missing_blocks = [b for b in blocks if b["id"] not in rendered_verbatim_ids]
    if missing_blocks:
        max_order = max(
            (s.get("order", i) for i, s in enumerate(sections) if isinstance(s.get("order", i), int)),
            default=-1,
        )
        next_order = max_order + 1
        for group in _group_uncovered_blocks(missing_blocks):
            if all(b["kind"] == "heading" for b in group):
                continue
            section = _build_section_from_blocks(group, order=next_order)
            section["role"] = "referencia"
            section["supplementary"] = True
            if section.get("title") in ("Conteúdo do Documento", "Itens do Documento", "Tabela do Documento"):
                section["title"] = "Conteúdo complementar"
            sections.append(section)
            next_order += 1

    panels_dict["sections"] = sections
    return panels_dict
