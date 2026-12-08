"""Rewrite every visible text of a panel (e.g. translation) without regenerating its JSON.

Asking the model to return the whole panel is fragile: large panels get truncated or
come back malformed, and the edit silently fails. Here the model only sees a flat
list of strings; the structure, numbers, roles and evidence are kept by code.
"""
import copy
import json
import re
from typing import Any, Callable, Dict, List, Tuple

# Keys whose string values are shown to the reader inside section content items.
_TEXT_KEYS = {'text', 'label', 'title', 'description', 'context', 'name', 'author', 'intro', 'unit'}
# Never rewritten: evidence, identifiers and enums used by the renderers.
_SKIP_KEYS = {'source_text', 'source_blocks', 'originalText', 'chartType', 'category', 'type', 'role'}
_NOT_TEXT = re.compile(r'^[\s\d.,:;%/+\-–—()R$€£¥#x×]*$|^https?://', re.IGNORECASE)

TRANSLATE_SYSTEM = '''Você reescreve textos de um painel conforme a instrução do usuário (normalmente tradução).
Recebe um objeto JSON {"id": "texto"}. Retorne SOMENTE um objeto JSON com exatamente os mesmos ids
e o texto reescrito como valor. Preserve números, unidades, datas, URLs, código, siglas, nomes próprios e
a formatação Markdown. Não omita, não resuma e não acrescente informação. Se um texto já estiver
no idioma pedido ou não for traduzível, devolva-o igual.'''


def _is_text(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip()) and not _NOT_TEXT.match(value)


def collect_texts(panel: Dict[str, Any]) -> List[Tuple[tuple, str]]:
    """Return (path, text) for each visible string. Paths address the panel dict."""
    found: List[Tuple[tuple, str]] = []

    def add(path, value):
        if _is_text(value):
            found.append((path, value))

    for key in ('title', 'subtitle', 'introduction', 'key_takeaway'):
        add((key,), panel.get(key))
    landing = panel.get('landing') if isinstance(panel.get('landing'), dict) else {}
    for key in ('headline', 'teaser', 'eyebrow'):
        add(('landing', key), landing.get(key))
    for i, topic in enumerate(landing.get('topics') or []):
        add(('landing', 'topics', i), topic)

    for s_index, section in enumerate(panel.get('sections') or []):
        if not isinstance(section, dict):
            continue
        base = ('sections', s_index)
        add(base + ('title',), section.get('title'))
        add(base + ('takeaway',), section.get('takeaway'))
        content = section.get('content')
        if not isinstance(content, dict):
            continue
        cbase = base + ('content',)
        for key in ('text', 'intro', 'description', 'author'):
            add(cbase + (key,), content.get(key))
        headers = content.get('headers') if isinstance(content.get('headers'), list) else []
        for h_index, header in enumerate(headers):
            add(cbase + ('headers', h_index), header)
        for d_index, item in enumerate(content.get('data') or []):
            ipath = cbase + ('data', d_index)
            if isinstance(item, str):
                add(ipath, item)
            elif isinstance(item, dict):
                is_row = section.get('type') == 'table'
                for key, value in item.items():
                    if key in _SKIP_KEYS:
                        continue
                    if is_row or key in _TEXT_KEYS:
                        add(ipath + (key,), value)
    return found


def _set(panel, path, value):
    target = panel
    for step in path[:-1]:
        target = target[step]
    target[path[-1]] = value


def apply_texts(panel: Dict[str, Any], items: List[Tuple[tuple, str]], rewritten: Dict[int, str]) -> Dict[str, Any]:
    updated = copy.deepcopy(panel)
    header_map: Dict[tuple, Dict[str, str]] = {}
    for index, (path, original) in enumerate(items):
        new = rewritten.get(index)
        if not isinstance(new, str) or not new.strip():
            continue
        _set(updated, path, new)
        if len(path) >= 5 and path[-2] == 'headers':
            header_map.setdefault(path[:3], {})[original] = new
    # Table rows are keyed by header: rename keys so cells follow translated headers.
    for content_path, mapping in header_map.items():
        content = updated['sections'][content_path[1]]['content']
        content['data'] = [
            {mapping.get(k, k): v for k, v in row.items()} if isinstance(row, dict) else row
            for row in content.get('data') or []
        ]
    return updated


def _chunks(items: List[Tuple[tuple, str]], limit: int = 9000):
    batch, size = [], 0
    for index, (_, text) in enumerate(items):
        if batch and size + len(text) > limit:
            yield batch
            batch, size = [], 0
        batch.append((index, text))
        size += len(text)
    if batch:
        yield batch


def _parse_mapping(raw: str) -> Dict[str, Any]:
    decoder = json.JSONDecoder()
    for match in re.finditer(r'\{', raw or ''):
        try:
            obj, _ = decoder.raw_decode(raw[match.start():])
        except ValueError:
            continue
        if isinstance(obj, dict):
            return obj
    raise ValueError('O modelo não retornou o JSON da reescrita.')


def rewrite_panel_texts(panel: Dict[str, Any], instruction: str,
                        invoke: Callable[[str, str], str]) -> Tuple[Dict[str, Any], int]:
    """Rewrite all visible texts following `instruction`. Returns (panel, changed_count)."""
    items = collect_texts(panel)
    rewritten: Dict[int, str] = {}
    for batch in _chunks(items):
        payload = {str(index): text for index, text in batch}
        prompt = (f'INSTRUÇÃO DO USUÁRIO: {instruction}\n'
                  'Se o idioma de destino não estiver explícito, use português do Brasil.\n'
                  f'TEXTOS:\n{json.dumps(payload, ensure_ascii=False)}')
        mapping = _parse_mapping(invoke(TRANSLATE_SYSTEM, prompt))
        for key, value in mapping.items():
            if str(key).isdigit() and isinstance(value, str):
                rewritten[int(key)] = value
    changed = sum(1 for index, (_, text) in enumerate(items)
                  if rewritten.get(index, text).strip() != text.strip())
    return apply_texts(panel, items, rewritten), changed
