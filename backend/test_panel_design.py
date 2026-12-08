import json
import tempfile
import unittest
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import panel_design


class DesignTests(unittest.TestCase):
    def setUp(self):
        panel_design._recent.clear()

    def tearDown(self):
        panel_design._recent.clear()

    def test_generations_avoid_last_three_families(self):
        with tempfile.TemporaryDirectory() as directory:
            designs = []
            for _ in range(40):
                design = panel_design.choose_design(Path(directory))
                self.assertNotIn(design['family'], [item['family'] for item in designs[-3:]])
                designs.append(design)
            self.assertEqual(len({item['edition'] for item in designs}), 40)

    def test_saved_history_survives_process_memory_reset(self):
        with tempfile.TemporaryDirectory() as directory:
            storage = Path(directory)
            previous = panel_design.choose_design(storage)
            (storage / 'result.json').write_text(json.dumps({'panels': {'design': previous}}), encoding='utf-8')
            (storage / 'parse_debug.json').write_text('{invalid', encoding='utf-8')
            panel_design._recent.clear()
            current = panel_design.choose_design(storage)
            self.assertNotEqual(current['family'], previous['family'])

    def test_concurrent_reservations_have_distinct_editions(self):
        with tempfile.TemporaryDirectory() as directory:
            with ThreadPoolExecutor(max_workers=4) as executor:
                designs = list(executor.map(lambda _: panel_design.choose_design(Path(directory)), range(16)))
            self.assertEqual(len({item['edition'] for item in designs}), 16)
            self.assertGreaterEqual(len({item['family'] for item in designs}), 4)

    def test_brief_contains_direction_without_changing_facts(self):
        with tempfile.TemporaryDirectory() as directory:
            design = panel_design.choose_design(Path(directory))
            brief = panel_design.design_prompt(design)
            self.assertIn(design['layout'], brief)
            self.assertIn(design['theme'], brief)
            self.assertIn('não autoriza inventar fatos', brief)

    def test_site_families_have_coherent_persisted_styles(self):
        with tempfile.TemporaryDirectory() as directory:
            for _ in range(16):
                design = panel_design.choose_design(Path(directory))
                self.assertEqual(design['version'], 2)
                self.assertEqual(tuple(design[key] for key in
                    ['typography', 'surface', 'navigation', 'decoration', 'rhythm']),
                    panel_design.SITE_STYLES[design['family']])
                self.assertIn('landing de uma única tela', panel_design.design_prompt(design))


if __name__ == '__main__':
    unittest.main()
