"""Edit a saved panel through small, validated operations instead of regenerating it.

The edit chat asks the model for a short list of operations (rename a section,
move it, change its type, rewrite its text, switch theme...). Code applies them,
so a request always produces a concrete, inspectable change, and the parts of the
panel that were not targeted stay byte-for-byte the same.
"""
import copy
import json
from typing import Any, Callable, Dict, List, Optional, Tuple

from panel_structure import FAMILY_ARC, ROLES, normalize_role
from panel_text import rewrite_panel_texts

THEMES = [
    'tech-modern', 'corporate-clean', 'creative-vibrant', 'nature-organic', 'dark-premium',
    'health-wellness', 'ocean-deep', 'sunset-warm', 'aurora-neon', 'desert-sand', 'arctic-ice',
    'midnight', 'vintage', 'pastel', 'mono', 'neon-dark', 'retro', 'forest', 'galaxy', 'cyberpunk',
]
LAYOUTS = ['executive', 'editorial', 'analytical', 'journey', 'mosaic', 'gallery', 'spotlight', 'ledger']
FAMILY_LAYOUT = {
    'atlas': 'analytical', 'journal': 'editorial', 'prism': 'mosaic', 'bulletin': 'executive',
    'chapters': 'journey', 'gallery': 'gallery', 'focus': 'spotlight', 'ledger': 'ledger',
}
DESIGN_OPTIONS = {
    'family': list(FAMILY_LAYOUT),
    'typography': ['sans', 'serif', 'humanist', 'mono'],
    'hero': ['split', 'banner', 'center', 'statement'],
    'surface': ['paper', 'outline', 'soft'],
    'density': ['comfortable', 'spacious'],
    'navigation': ['tabs', 'rail'],
    'decoration': ['grid', 'halo', 'lines', 'quiet'],
    'rhythm': ['balanced', 'alternating', 'featured'],
}
SECTION_TYPES = ['narrative', 'list', 'table', 'quote', 'kpis', 'charts', 'pie', 'comparison', 'timeline',
                 'scorecard', 'stats', 'gauge', 'funnel', 'pyramid', 'radar', 'matrix']
PANEL_FIELDS = ['title', 'subtitle', 'introduction', 'key_takeaway']
LANDING_FIELDS = ['headline', 'teaser', 'eyebrow', 'topics']
SECTION_FIELDS = ['title', 'takeaway', 'type', 'role', 'size', 'position', 'colspan', 'box']
SIZES = ['small', 'normal', 'large', 'full']
POSITIONS = ['auto', 'bottom-right', 'bottom-left']


class EditError(ValueError):
    pass


def _sorted_sections(panel: Dict[str, Any]) -> List[Dict[str, Any]]:
    sections = [s for s in panel.get('sections') or [] if isinstance(s, dict)]
    sections.sort(key=lambda s: s.get('order') if isinstance(s.get('order'), (int, float)) else 0)
    return sections


def _renumber(panel: Dict[str, Any], sections: List[Dict[str, Any]]) -> None:
    for index, section in enumerate(sections):
        section['order'] = index
    panel['sections'] = sections


def _preview(value: Any, limit: int) -> Tuple[Any, bool]:
    """Shorten long content for the prompt; report whether something was cut."""
    if isinstance(value, list) and len(value) > limit:
        return value[:limit], True
    return value, False


def describe_panel(panel: Dict[str, Any]) -> Dict[str, Any]:
    """Compact view of the panel for the model: numbered sections, no evidence text."""
    sections = []
    for number, section in enumerate(_sorted_sections(panel), start=1):
        content = {k: v for k, v in (section.get('content') or {}).items()
                   if k not in ('source_text', 'originalText')} if isinstance(section.get('content'), dict) else section.get('content')
        cut = False
        if isinstance(content, dict) and 'data' in content:
            content['data'], cut = _preview(content['data'], 20)
        entry = {'n': number, **{k: section.get(k) for k in SECTION_FIELDS if section.get(k) not in (None, '')},
                 'content': content}
        if cut:
            entry['content_truncated'] = f"mostrando 20 de {len(section['content']['data'])} itens"
        sections.append(entry)
    return {
        **{k: panel.get(k) for k in PANEL_FIELDS},
        'landing': panel.get('landing'),
        'layout': panel.get('layout'),
        'theme': (panel.get('theme') or {}).get('name'),
        'design': {k: (panel.get('design') or {}).get(k) for k in DESIGN_OPTIONS},
        'sections': sections,
    }


def _find(sections: List[Dict[str, Any]], ref: Any) -> int:
    """Resolve a section by its displayed number (1-based) or by title."""
    if isinstance(ref, bool) or ref is None:
        raise EditError('seção não informada')
    if isinstance(ref, (int, float)) or (isinstance(ref, str) and ref.strip().isdigit()):
        index = int(ref) - 1
        if 0 <= index < len(sections):
            return index
        raise EditError(f'seção {ref} não existe (o painel tem {len(sections)})')
    wanted = str(ref).strip().casefold()
    for index, section in enumerate(sections):
        if str(section.get('title') or '').strip().casefold() == wanted:
            return index
    for index, section in enumerate(sections):
        if wanted and wanted in str(section.get('title') or '').casefold():
            return index
    raise EditError(f'seção "{ref}" não encontrada')


def _label(section: Dict[str, Any]) -> str:
    return f'"{section.get("title") or section.get("type")}"'


def _check(value: Any, allowed: List[str], what: str) -> str:
    if value not in allowed:
        raise EditError(f'{what} inválido: {value}')
    return value


def _set_theme(panel: Dict[str, Any], name: str) -> None:
    _check(name, THEMES, 'tema')
    panel['theme'] = {**(panel.get('theme') or {}), 'name': name}
    if isinstance(panel.get('design'), dict):
        panel['design']['theme'] = name


def _apply_one(panel: Dict[str, Any], op: Dict[str, Any], invoke: Optional[Callable]) -> str:
    kind = op.get('op')
    sections = _sorted_sections(panel)

    if kind == 'set_field':
        field = _check(op.get('field'), PANEL_FIELDS, 'campo')
        panel[field] = str(op.get('value') or '')
        return f'{field} atualizado'

    if kind == 'set_landing':
        field = _check(op.get('field'), LANDING_FIELDS, 'campo da capa')
        landing = dict(panel.get('landing') or {})
        value = op.get('value')
        landing[field] = [str(v) for v in value][:3] if field == 'topics' and isinstance(value, list) else str(value or '')
        panel['landing'] = landing
        return f'capa: {field} atualizado'

    if kind == 'set_theme':
        _set_theme(panel, op.get('name'))
        return f'tema alterado para {op.get("name")}'

    if kind == 'set_layout':
        panel['layout'] = _check(op.get('layout'), LAYOUTS, 'composição')
        if isinstance(panel.get('design'), dict):
            panel['design']['layout'] = panel['layout']
        return f'composição alterada para {panel["layout"]}'

    if kind == 'set_design':
        key = op.get('key')
        if key not in DESIGN_OPTIONS:
            raise EditError(f'opção de design inválida: {key}')
        value = _check(op.get('value'), DESIGN_OPTIONS[key], key)
        design = dict(panel.get('design') or {})
        design[key] = value
        if key == 'family':
            design['layout'] = panel['layout'] = FAMILY_LAYOUT[value]
            design['arc'] = FAMILY_ARC[value]
        panel['design'] = design
        return f'design: {key} = {value}'

    if kind == 'update_section':
        index = _find(sections, op.get('section'))
        section = sections[index]
        changes = op.get('changes') or {}
        if not isinstance(changes, dict) or not changes:
            raise EditError('nenhuma alteração informada para a seção')
        for key, value in changes.items():
            if key == 'type':
                section['type'] = _check(value, SECTION_TYPES, 'tipo de seção')
            elif key == 'role':
                section['role'] = normalize_role(value, section.get('type', ''))
            elif key == 'size':
                section['size'] = _check(value, SIZES, 'tamanho')
            elif key == 'position':
                section['position'] = _check(value, POSITIONS, 'posição')
            elif key == 'colspan':
                section['colspan'] = 2 if int(value) >= 2 else 1
            elif key in ('title', 'takeaway'):
                section[key] = str(value or '')
            elif key == 'box':
                if value is None:
                    section.pop('box', None)
                elif isinstance(value, dict):
                    col = max(1, min(12, int(value.get('col', 1))))
                    span = max(1, min(13 - col, int(value.get('span', 1))))
                    b: dict = {'col': col, 'span': span}
                    if value.get('minHeight'):
                        b['minHeight'] = max(50, int(value['minHeight']))
                    section['box'] = b
                else:
                    raise EditError('box deve ser um objeto {col, span, minHeight?} ou null para limpar')
            elif key == 'content':
                if not isinstance(value, dict):
                    raise EditError('content deve ser um objeto')
                evidence = (section.get('content') or {}).get('source_text') if isinstance(section.get('content'), dict) else None
                section['content'] = {**value, **({'source_text': evidence} if evidence and 'source_text' not in value else {})}
            elif key == 'content_merge':
                if not isinstance(value, dict):
                    raise EditError('content_merge deve ser um objeto')
                section['content'] = {**(section.get('content') or {}), **value}
            else:
                raise EditError(f'campo de seção desconhecido: {key}')
        _renumber(panel, sections)
        return f'seção {_label(section)} atualizada'

    if kind == 'add_section':
        new = op.get('section')
        if not isinstance(new, dict) or not new.get('content'):
            raise EditError('a nova seção precisa de type e content')
        new = copy.deepcopy(new)
        new['type'] = _check(new.get('type', 'narrative'), SECTION_TYPES, 'tipo de seção')
        new['role'] = normalize_role(new.get('role'), new['type'])
        new.setdefault('size', 'normal')
        if op.get('after') not in (None, ''):
            position = _find(sections, op['after']) + 1
        elif op.get('before') not in (None, ''):
            position = _find(sections, op['before'])
        else:
            position = len(sections)
        sections.insert(position, new)
        _renumber(panel, sections)
        return f'seção {_label(new)} adicionada na posição {position + 1}'

    if kind == 'remove_section':
        index = _find(sections, op.get('section'))
        removed = sections.pop(index)
        _renumber(panel, sections)
        return f'seção {_label(removed)} removida'

    if kind == 'move_section':
        index = _find(sections, op.get('section'))
        section = sections.pop(index)
        to = op.get('to')
        if to == 'first':
            target = 0
        elif to == 'last':
            target = len(sections)
        elif op.get('after') not in (None, ''):
            target = _find(sections, op['after']) + 1
        elif op.get('before') not in (None, ''):
            target = _find(sections, op['before'])
        elif isinstance(to, (int, float)) or (isinstance(to, str) and to.isdigit()):
            target = max(0, min(len(sections), int(to) - 1))
        else:
            raise EditError('destino da movimentação não informado')
        sections.insert(target, section)
        _renumber(panel, sections)
        return f'seção {_label(section)} movida para a posição {target + 1}'

    if kind == 'rewrite_texts':
        if invoke is None:
            raise EditError('reescrita indisponível')
        instruction = str(op.get('instruction') or '').strip()
        if not instruction:
            raise EditError('instrução de reescrita vazia')
        refs = op.get('sections') or []
        if refs:
            indexes = sorted({_find(sections, ref) for ref in refs})
            scope = {'sections': [sections[i] for i in indexes]}
            rewritten, changed = rewrite_panel_texts(scope, instruction, invoke)
            for i, section in zip(indexes, rewritten['sections']):
                sections[i] = section
            _renumber(panel, sections)
        else:
            rewritten, changed = rewrite_panel_texts(panel, instruction, invoke)
            panel.clear()
            panel.update(rewritten)
        if not changed:
            raise EditError('a reescrita não alterou nenhum texto')
        return f'{changed} textos reescritos'

    raise EditError(f'operação desconhecida: {kind}')


def apply_operations(panel: Dict[str, Any], operations: List[Dict[str, Any]],
                     invoke: Optional[Callable[[str, str], str]] = None) -> Tuple[Dict[str, Any], List[str], List[str]]:
    """Apply operations in order. Returns (panel, applied descriptions, error descriptions)."""
    updated = copy.deepcopy(panel)
    applied, errors = [], []
    for op in operations or []:
        if not isinstance(op, dict):
            continue
        try:
            applied.append(_apply_one(updated, op, invoke))
        except (EditError, ValueError, TypeError, KeyError) as exc:
            errors.append(f'{op.get("op", "operação")}: {exc}')
    return updated, applied, errors


def operations_guide() -> str:
    roles = ', '.join(ROLES)
    return f'''OPERAÇÕES DISPONÍVEIS (campo "operations", aplicadas em ordem)
Seções são identificadas pelo número "n" mostrado no painel (1, 2, 3...) ou pelo título.
- {{"op":"set_field","field":"title|subtitle|introduction|key_takeaway","value":"..."}}
- {{"op":"set_landing","field":"headline|teaser|eyebrow|topics","value":"..." ou ["até 3"]}}
- {{"op":"set_theme","name":"{'|'.join(THEMES)}"}}
- {{"op":"set_layout","layout":"{'|'.join(LAYOUTS)}"}}
- {{"op":"set_design","key":"family|typography|hero|surface|density|navigation|decoration|rhythm","value":"..."}}
  family: atlas (observatório), journal (jornal), prism (mosaico), bulletin (executivo), chapters (jornada),
  gallery (galeria), focus (pôster), ledger (dossiê). Opções: {json.dumps(DESIGN_OPTIONS, ensure_ascii=False)}
- {{"op":"update_section","section":2,"changes":{{"title":"...","takeaway":"...","type":"...","role":"...",
  "size":"small|normal|large|full","position":"auto|bottom-right|bottom-left","colspan":1|2,
  "box":{{"col":1,"span":6,"minHeight":200}} ou null para remover posição manual,
  "content":{{...substitui todo o conteúdo...}},"content_merge":{{...altera só as chaves informadas...}}}}}}
- {{"op":"add_section","section":{{"type":"...","role":"...","title":"...","takeaway":"...","size":"normal","content":{{...}}}},"after":3}}
- {{"op":"remove_section","section":4}}
- {{"op":"move_section","section":5,"to":"first|last|<número>"}} ou com "after"/"before": <seção>
- {{"op":"rewrite_texts","instruction":"traduza para inglês | resuma | torne mais formal ...","sections":[2,3]}}
  (sem "sections" reescreve todo o painel; use para tradução, tom, concisão e linguagem)
Tipos de seção: {', '.join(SECTION_TYPES)}. Papéis: {roles}.
Formato de content por tipo: narrative {{"text"}}; list {{"data":[{{"text"}}]}}; table {{"headers":[],"data":[{{}}]}};
kpis {{"data":[{{"label","value","unit","context"}}]}}; charts {{"chartType":"bar|line|area","data":[{{"name","Serie":n}}]}};
pie {{"data":[{{"name","value"}}]}}; timeline {{"data":[{{"date","title","description"}}]}}; quote {{"text","author"}};
comparison/scorecard/stats/gauge/funnel/pyramid {{"data":[{{"label","value"}}]}}; matrix {{"data":[{{"label","category","description"}}]}}.
Ao mudar o type de uma seção, envie também o content no formato do novo tipo.
Se a seção estiver com content_truncated, NÃO use "content" (perderia itens): use content_merge ou outras operações.'''
