#!/usr/bin/env python3
"""Testa o parser de JSON do LLM."""
import json
import re
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

def _extract_json_from_text(text):
    """Test version - extracts JSON from arbitrary text."""
    # Method 1: full parse
    try:
        data = json.loads(text)
        if isinstance(data, dict):
            return data, True
    except (json.JSONDecodeError, ValueError):
        pass

    # Method 2: Extract from markdown code blocks with brace counting
    in_code_block = False
    code_block_content = ""
    idx = 0
    skip_lang = False
    while idx < len(text):
        if idx + 3 <= len(text) and text[idx:idx+3] == '```':
            if in_code_block:
                if code_block_content.strip().startswith('{'):
                    try:
                        data = json.loads(code_block_content)
                        if isinstance(data, dict):
                            return data, True
                    except (json.JSONDecodeError, ValueError):
                        # Retry: fix embedded newlines in JSON strings
                        repaired = re.sub(
                            r'(?<=: ")([^"]*?)\n([^"]*?)(?=")',
                            r'\1\\n\2',
                            code_block_content
                        )
                        try:
                            data = json.loads(repaired)
                            if isinstance(data, dict):
                                return data, True
                        except (json.JSONDecodeError, ValueError):
                            pass
                in_code_block = False
                code_block_content = ""
            else:
                in_code_block = True
                # Check for language tag (e.g. ```json, ```python)
                rest = text[idx+3:].lstrip()
                skip_lang = bool(re.match(r'^(json|python|js|txt|plaintext)\s*$', rest, re.IGNORECASE))
                idx += 3
                continue
        elif in_code_block:
            if skip_lang and '\n' not in code_block_content:
                continue
            code_block_content += text[idx]
        idx += 1

    # Method 3: brace scan from left to right
    brace_positions = [i for i, c in enumerate(text) if c == '{']
    for start in brace_positions:
        for end in range(start + 10, min(start + 50000, len(text))):
            candidate = text[start:end]
            try:
                data = json.loads(candidate)
                if isinstance(data, dict) and 'title' in data:
                    return data, True
            except (json.JSONDecodeError, ValueError):
                continue

    # Method 4: clean-up (remove text before first { and after last })
    cleaned = text
    first_brace = cleaned.find('{')
    if first_brace > 0:
        cleaned = cleaned[first_brace:]
    last_brace = cleaned.rfind('}')
    if last_brace > 0 and last_brace < len(cleaned) - 1:
        cleaned = cleaned[:last_brace + 1]

    try:
        data = json.loads(cleaned)
        if isinstance(data, dict):
            return data, True
    except (json.JSONDecodeError, ValueError):
        pass

    # Method 5: Python-style fixes
    try:
        fixed = cleaned.replace("'", '"')
        fixed = re.sub(r',\s*([\]}])', r'\1', fixed)
        fixed = re.sub(r'\bTrue\b', 'true', fixed)
        fixed = re.sub(r'\bFalse\b', 'false', fixed)
        fixed = re.sub(r'\bNone\b', 'null', fixed)
        data = json.loads(fixed)
        if isinstance(data, dict):
            return data, True
    except (json.JSONDecodeError, ValueError):
        pass

    return None, False


def test_parser():
    """Run test cases."""
    tests = [
        ('JSON valido simples', '{"title": "Teste", "panel_type": "dashboard"}'),
        ('Com bloco markdown json', 'Aqui esta:\n\n```json\n{"title": "Relatorio", "panel_type": "full-dashboard"}\n```'),
        ('Com bloco markdown', 'Resultado:\n\n```\n{"title": "Scorecard", "panel_type": "scorecard"}\n```'),
        ('Com Python True/False', '{"title": "Teste", "panel_type": "dashboard", "active": True, "done": False}'),
        ('Com trailing comma', '{"title": "Teste", "panel_type": "dashboard", "count": 5,}'),
        ('Longo com preambulo', 'Deixe-me analisar este documento...\n\nOs resultados sao claros:\n\n```json\n{"title": "Analisar Q4", "panel_type": "analytical", "sections": [{"type": "narrative", "title": "Resumo"}]}\n```'),
        ('Sem bloco, texto solto', 'Com base na minha analise: {"title": "Direto", "panel_type": "report"}'),
        ('Com None do Python', '{"title": "Teste", "panel_type": "dashboard", "data": None, "active": True}'),
        ('Multiline JSON no bloco', "Aqui esta o resultado:\n\n```json\n{\n  \"title\": \"Multiline\",\n  \"panel_type\": \"report\",\n  \"sections\": [\n    {\"type\": \"narrative\", \"title\": \"Intro\", \"content\": {\"text\": \"Primeiro paragrafo.\\n\\nSegundo paragrafo.\\n\\nTerceiro paragrafo.\"}}\n  ]\n}\n```"),
    ]

    print("=" * 60)
    print("TESTES DO PARSER JSON")
    print("=" * 60)

    all_pass = True
    for name, input_text in tests:
        result, success = _extract_json_from_text(input_text)
        status = "PASS" if success else "FAIL"
        if not success:
            all_pass = False

        title = result.get('title', '???') if result else '???'
        sections = len(result.get('sections', [])) if result else 0
        preview = input_text[:80].replace('\n', ' ')

        print(f"\n{status} | {name}")
        print(f"     -> title='{title}', sections={sections}")
        print(f"     -> input preview: {preview}...")

        if not success:
            print(f"     *** FAILED to extract from: {repr(input_text[:200])}")

    print("\n" + "=" * 60)
    print(f"RESULTADO: {'TODOS OS TESTES PASSARAM' if all_pass else 'ALGUNS TESTES FALHARAM'}")
    print("=" * 60)
    return all_pass


if __name__ == '__main__':
    success = test_parser()
    sys.exit(0 if success else 1)
