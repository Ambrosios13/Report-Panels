"""Editorial structure of a panel: semantic section roles and logical reading arcs.

The LLM writes the content and labels every section with a role. The order is
not left to the model: each visual family uses a reading arc (a fixed order of
roles), so panels vary in composition while always following a logical path.
"""
import re
from typing import Any, Dict, List, Optional


# role -> (label shown to the reader, what belongs in the section)
ROLES: Dict[str, tuple] = {
    'sintese': ('Síntese', 'conclusão central e os 3 a 5 pontos que o leitor precisa saber antes de tudo'),
    'contexto': ('Contexto', 'objetivo, escopo, partes envolvidas, origem e premissas'),
    'indicadores': ('Indicadores', 'números-chave, sempre com unidade, período e base'),
    'achados': ('Achados', 'conteúdo principal: fatos, resultados, explicações e teses'),
    'cronologia': ('Cronologia', 'datas, prazos, vigências e etapas em ordem temporal'),
    'condicoes': ('Condições', 'obrigações, regras, requisitos, critérios e exceções'),
    'riscos': ('Pontos de atenção', 'riscos, limitações, divergências, lacunas e pendências'),
    'decisoes': ('Decisões', 'decisões, aprovações e recomendações explícitas do documento'),
    'acoes': ('Próximos passos', 'ações, responsáveis e prazos de execução declarados'),
    'referencia': ('Referência', 'dados detalhados para consulta: tabelas completas, anexos e especificações'),
}

# Three logical arcs. Síntese always opens and Referência always closes.
ARCS: Dict[str, Dict[str, Any]] = {
    'pyramid': {
        'label': 'pirâmide (conclusão primeiro)',
        'logic': 'resposta → o que foi decidido e o que fazer → evidências → ressalvas → contexto',
        'order': ['sintese', 'decisoes', 'acoes', 'indicadores', 'achados', 'riscos',
                  'condicoes', 'cronologia', 'contexto', 'referencia'],
    },
    'narrative': {
        'label': 'narrativa (contexto primeiro)',
        'logic': 'situação → como evoluiu → o que se constatou → implicações → desfecho',
        'order': ['sintese', 'contexto', 'cronologia', 'achados', 'indicadores', 'condicoes',
                  'riscos', 'decisoes', 'acoes', 'referencia'],
    },
    'evidence': {
        'label': 'evidência (dados primeiro)',
        'logic': 'números → o que eles mostram → em que contexto → regras e ressalvas → conclusões',
        'order': ['sintese', 'indicadores', 'achados', 'contexto', 'condicoes', 'cronologia',
                  'riscos', 'decisoes', 'acoes', 'referencia'],
    },
}

FAMILY_ARC = {
    'bulletin': 'pyramid', 'focus': 'pyramid', 'gallery': 'pyramid',
    'journal': 'narrative', 'chapters': 'narrative',
    'atlas': 'evidence', 'ledger': 'evidence', 'prism': 'evidence',
}

_ROLE_ALIASES = {
    'summary': 'sintese', 'executive_summary': 'sintese', 'resumo': 'sintese', 'síntese': 'sintese',
    'context': 'contexto', 'background': 'contexto', 'escopo': 'contexto',
    'kpi': 'indicadores', 'kpis': 'indicadores', 'metrics': 'indicadores', 'numeros': 'indicadores',
    'findings': 'achados', 'results': 'achados', 'conteudo': 'achados', 'analise': 'achados',
    'timeline': 'cronologia', 'prazos': 'cronologia', 'datas': 'cronologia',
    'conditions': 'condicoes', 'condições': 'condicoes', 'obrigacoes': 'condicoes',
    'requirements': 'condicoes', 'regras': 'condicoes', 'requisitos': 'condicoes',
    'risks': 'riscos', 'risco': 'riscos', 'pendencias': 'riscos', 'atencao': 'riscos',
    'decisions': 'decisoes', 'decisões': 'decisoes', 'recomendacoes': 'decisoes',
    'recommendations': 'decisoes',
    'actions': 'acoes', 'ações': 'acoes', 'next_steps': 'acoes', 'proximos_passos': 'acoes',
    'reference': 'referencia', 'referência': 'referencia', 'appendix': 'referencia',
    'anexo': 'referencia', 'detalhes': 'referencia',
}

_TYPE_ROLE = {
    'kpis': 'indicadores', 'stats': 'indicadores', 'gauge': 'indicadores', 'scorecard': 'indicadores',
    'timeline': 'cronologia',
}


def arc_for(design: Optional[dict]) -> str:
    design = design or {}
    if design.get('arc') in ARCS:
        return design['arc']
    return FAMILY_ARC.get(design.get('family'), 'pyramid')


def normalize_role(role: Any, section_type: str = '') -> str:
    key = re.sub(r'[\s-]+', '_', str(role or '').strip().casefold())
    if key in ROLES:
        return key
    if key in _ROLE_ALIASES:
        return _ROLE_ALIASES[key]
    return _TYPE_ROLE.get(section_type, 'achados')


def _has_content(section: Dict[str, Any]) -> bool:
    content = section.get('content')
    if isinstance(content, str):
        return bool(content.strip())
    if not isinstance(content, dict):
        return False
    for key in ('text', 'data', 'source_text', 'intro', 'items', 'events', 'rows'):
        value = content.get(key)
        if isinstance(value, str) and value.strip():
            return True
        if isinstance(value, list) and value:
            return True
    return False


def structure_sections(panel: Dict[str, Any], arc: str) -> Dict[str, Any]:
    """Assign roles, guarantee one opening synthesis and order sections by the arc."""
    if not isinstance(panel, dict):
        return panel
    order = ARCS.get(arc, ARCS['pyramid'])['order']
    rank = {role: index for index, role in enumerate(order)}

    sections: List[Dict[str, Any]] = []
    for index, section in enumerate(panel.get('sections') or []):
        if not isinstance(section, dict) or not _has_content(section):
            continue
        section = dict(section)
        section['role'] = normalize_role(section.get('role'), section.get('type', ''))
        section['_index'] = (section.get('order') if isinstance(section.get('order'), int) else index, index)
        sections.append(section)

    syntheses = [s for s in sections if s['role'] == 'sintese']
    for extra in syntheses[1:]:
        extra['role'] = 'achados'
    if not syntheses and panel.get('key_takeaway'):
        points = [p.strip() for p in re.split(r'(?<=[.!?])\s+', panel['key_takeaway']) if p.strip()]
        sections.append({
            'type': 'list', 'role': 'sintese', 'title': 'Síntese', 'size': 'large',
            'content': {'data': [{'text': point} for point in points]}, '_index': (-1, -1),
        })

    # Sections a user pinned to a corner keep their place at the end.
    sections.sort(key=lambda s: (
        s.get('position') in ('bottom-right', 'bottom-left'),
        rank.get(s['role'], rank['achados']),
        s['_index'],
    ))
    for position, section in enumerate(sections):
        section.pop('_index', None)
        section['order'] = position
    panel['sections'] = sections
    meta = panel.get('metadata') if isinstance(panel.get('metadata'), dict) else {}
    panel['metadata'] = {**meta, 'reading_arc': arc}
    return panel


def editorial_rules(arc: str) -> str:
    """Prompt fragment shared by single-document and multi-document generation."""
    spec = ARCS.get(arc, ARCS['pyramid'])
    roles = '\n'.join(f'- {key}: {label} — {desc}' for key, (label, desc) in ROLES.items())
    return f'''PAPÉIS DE SEÇÃO (campo "role", obrigatório em toda seção)
{roles}

ARCO DE LEITURA DESTA EDIÇÃO: {spec['label']}
Lógica: {spec['logic']}.
Ordem dos papéis: {' → '.join(spec['order'])}.
O sistema ordena as seções por esse arco. Crie apenas os papéis que o documento sustenta;
nunca crie uma seção para preencher um papel vazio. Vários papéis "achados" são permitidos
quando o conteúdo principal tem temas distintos; nesse caso, ordene-os logicamente em "order".'''
