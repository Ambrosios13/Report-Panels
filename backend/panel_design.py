"""Choose and persist a presentation brief independently of generated facts."""
import json
import secrets
import threading
from collections import deque


PROFILES = {
    'atlas': ('analytical', ['midnight', 'arctic-ice', 'ocean-deep'], ['sans', 'mono'], ['split', 'banner'], 'Compare as evidências e destaque relações entre os dados.'),
    'journal': ('editorial', ['corporate-clean', 'mono', 'vintage'], ['serif', 'humanist'], ['statement', 'split'], 'Construa um argumento: contexto, descobertas e implicações.'),
    'prism': ('mosaic', ['creative-vibrant', 'pastel', 'tech-modern'], ['sans', 'humanist'], ['banner', 'center'], 'Alterne sínteses e evidências em blocos de tamanhos variados.'),
    'bulletin': ('executive', ['dark-premium', 'forest', 'corporate-clean'], ['sans', 'serif'], ['split', 'statement'], 'Apresente a conclusão primeiro e depois as evidências que a sustentam.'),
    'chapters': ('journey', ['nature-organic', 'sunset-warm', 'ocean-deep'], ['serif', 'humanist'], ['center', 'banner'], 'Conduza a leitura por etapas lógicas; use cronologia somente quando documentada.'),
    'gallery': ('gallery', ['mono', 'galaxy', 'arctic-ice'], ['sans', 'serif'], ['center', 'statement'], 'Trate cada descoberta como uma peça: uma ideia clara por seção, com espaço visual.'),
    'focus': ('spotlight', ['midnight', 'dark-premium', 'health-wellness'], ['humanist', 'sans'], ['statement', 'banner'], 'Dê protagonismo à evidência central e use as demais seções para aprofundá-la.'),
    'ledger': ('ledger', ['corporate-clean', 'desert-sand', 'neon-dark'], ['mono', 'sans'], ['split', 'banner'], 'Organize uma leitura precisa, com comparações e detalhes verificáveis.'),
    'radar-room': ('war-room', ['neon-dark', 'cyberpunk', 'electric-blue'], ['mono', 'sans'], ['banner', 'split'], 'Monte um painel de comando: métricas densas, alertas e status em tempo real.'),
    'canvas': ('canvas', ['lavender-mist', 'cherry-blossom', 'peach-cream'], ['humanist', 'sans'], ['center', 'banner'], 'Distribua as descobertas como uma tela livre: blocos assimétricos, destaques visuais.'),
    'briefing': ('briefing', ['noir', 'steel-grey', 'nordic-frost'], ['sans', 'serif'], ['statement', 'split'], 'Resuma para decisores: conclusão, evidência-chave e recomendação, sem desvios.'),
    'catalog': ('catalog', ['terracotta', 'autumn-leaf', 'desert-sand'], ['serif', 'humanist'], ['center', 'statement'], 'Liste e classifique elementos como um catálogo: ficha por item, com detalhes padronizados.'),
    'timeline-story': ('chronicle', ['deep-purple', 'blood-moon', 'tropical'], ['serif', 'humanist'], ['banner', 'center'], 'Narre a evolução cronológica como uma história: cada marco com contexto e consequência.'),
    'dashboard-ops': ('operations', ['blueprint', 'acid-green', 'neon-violet'], ['mono', 'sans'], ['split', 'banner'], 'Painel operacional: métricas compactas, barras de progresso e alertas lado a lado.'),
    'magazine': ('magazine', ['rose-gold', 'solar-flare', 'ocean-breeze'], ['humanist', 'serif'], ['banner', 'statement'], 'Diagramação editorial com destaques visuais, citações e imagens de impacto.'),
    'scoresheet': ('scoresheet', ['emerald-night', 'mint-fresh', 'arctic-ice'], ['sans', 'mono'], ['split', 'center'], 'Avaliação estruturada: scores, barras de progresso e indicadores com benchmarks.'),
}

# Estilos visuais radicalmente diferentes (definidos em frontend/src/panelStyles.js)
STYLES = ['zine', 'jornal', 'terminal', 'brutal', 'swiss', 'neon', 'pastel', 'blueprint', 'luxo']

_lock = threading.Lock()
_recent = deque(maxlen=16)


def choose_design(storage):
    """Avoid recent families, including saved results and concurrent reservations."""
    with _lock:
        previous = list(_recent)
        paths = []
        for path in storage.glob('*.json'):
            try:
                paths.append((path.stat().st_mtime_ns, path))
            except OSError:
                continue
        for _, path in sorted(paths, key=lambda item: item[0], reverse=True)[:16]:
            try:
                design = json.loads(path.read_text(encoding='utf-8')).get('panels', {}).get('design', {})
                if design.get('family') and design not in previous:
                    previous.append(design)
            except (OSError, ValueError, AttributeError):
                continue
        excluded = [item.get('family') for item in previous[:3]]
        family = secrets.choice([key for key in PROFILES if key not in excluded])
        layout, themes, fonts, heroes, direction = PROFILES[family]
        design = {
            'version': 1, 'edition': secrets.token_hex(8), 'family': family,
            'layout': layout, 'theme': secrets.choice(themes),
            'typography': secrets.choice(fonts), 'hero': secrets.choice(heroes),
            'surface': secrets.choice(['paper', 'outline', 'soft']),
            'density': secrets.choice(['comfortable', 'spacious']),
            'navigation': secrets.choice(['tabs', 'rail']),
            'decoration': secrets.choice(['grid', 'halo', 'lines', 'quiet']),
            'rhythm': secrets.choice(['balanced', 'alternating', 'featured']),
            'direction': direction,
            'style': secrets.choice([s for s in STYLES if s not in [item.get('style') for item in previous[:4]]]),
        }
        _recent.appendleft(design.copy())
        return design


def design_prompt(design):
    return ('DIREÇÃO DE ARTE DESTA EDIÇÃO (apenas apresentação, nunca dados):\n'
            + json.dumps(design, ensure_ascii=False)
            + '\nUse o layout e o tema desta direção. Varie títulos, abertura e seleção de tipos conforme o conteúdo. '
            'A direção não autoriza inventar fatos nem mudar a ordem temporal ou o significado dos dados. '
            'Use colspan=2/size=full só quando a seção realmente precisar de toda a largura; '
            'prefira normal e large para permitir composições variadas.')
