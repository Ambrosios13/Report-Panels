"""Section roles and reading arcs keep any composition logically ordered."""
import json
import unittest

import main
import panel_design
from panel_structure import ARCS, FAMILY_ARC, normalize_role, structure_sections


def _panel():
    return {'title': 'Termo', 'key_takeaway': 'O estágio foi prorrogado até 17/12/2027.', 'sections': [
        {'role': 'acoes', 'type': 'list', 'title': 'Atualizar cadastros', 'content': {'data': [{'text': 'RH atualiza o sistema.'}]}},
        {'role': 'contexto', 'type': 'table', 'title': 'Partes', 'content': {'headers': ['A'], 'data': [{'A': 'x'}]}},
        {'role': 'sintese', 'type': 'list', 'title': 'Síntese', 'content': {'data': [{'text': 'Prorrogação de 12 meses.'}]}},
        {'role': 'cronologia', 'type': 'timeline', 'title': 'Vigência', 'content': {'data': [{'date': '2026', 'title': 'Início'}]}},
        {'type': 'kpis', 'title': 'Números', 'content': {'data': [{'label': 'Duração', 'value': 12, 'unit': 'meses'}]}},
        {'role': 'achados', 'type': 'narrative', 'title': 'Vazia', 'content': {'text': '  '}},
    ]}


class PanelStructureTests(unittest.TestCase):
    def test_every_arc_opens_with_synthesis_and_follows_its_order(self):
        for arc, spec in ARCS.items():
            sections = structure_sections(_panel(), arc)['sections']
            roles = [s['role'] for s in sections]
            self.assertEqual(roles[0], 'sintese')
            self.assertEqual(roles, sorted(roles, key=spec['order'].index))
            self.assertEqual([s['order'] for s in sections], list(range(len(sections))))

    def test_arcs_produce_different_compositions(self):
        orders = {tuple(s['title'] for s in structure_sections(_panel(), arc)['sections']) for arc in ARCS}
        self.assertEqual(len(orders), len(ARCS))

    def test_empty_sections_are_dropped(self):
        titles = [s['title'] for s in structure_sections(_panel(), 'pyramid')['sections']]
        self.assertNotIn('Vazia', titles)

    def test_single_synthesis_is_enforced(self):
        panel = _panel()
        panel['sections'].append({'role': 'summary', 'type': 'list', 'content': {'data': [{'text': 'Outra'}]}})
        roles = [s['role'] for s in structure_sections(panel, 'evidence')['sections']]
        self.assertEqual(roles.count('sintese'), 1)

    def test_missing_synthesis_is_built_from_key_takeaway(self):
        panel = _panel()
        panel['sections'] = [s for s in panel['sections'] if s.get('role') != 'sintese']
        first = structure_sections(panel, 'narrative')['sections'][0]
        self.assertEqual(first['role'], 'sintese')
        self.assertEqual(first['content']['data'][0]['text'], 'O estágio foi prorrogado até 17/12/2027.')

    def test_roles_are_normalized_or_inferred(self):
        self.assertEqual(normalize_role('Next Steps'), 'acoes')
        self.assertEqual(normalize_role(None, 'kpis'), 'indicadores')
        self.assertEqual(normalize_role('qualquer', 'narrative'), 'achados')

    def test_design_carries_arc_and_prompt_explains_it(self):
        design = panel_design.choose_design(main.PROCESSED_STORAGE)
        self.assertEqual(design['arc'], FAMILY_ARC[design['family']])
        self.assertIn('ARCO DE LEITURA', panel_design.design_prompt(design))

    def test_parser_applies_structure_and_keeps_role(self):
        raw = json.dumps(_panel())
        panels = main._parse_llm_response(raw, blocks=[], document_text='x', arc='pyramid')
        self.assertEqual(panels.sections[0].role, 'sintese')
        self.assertEqual(panels.metadata['reading_arc'], 'pyramid')


if __name__ == '__main__':
    unittest.main()
