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
}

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
