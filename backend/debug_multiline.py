#!/usr/bin/env python3
"""Debug: por que o multiline falha?"""
import json
import re

text = '''Aqui esta o resultado:

```json
{
  "title": "Multiline",
  "panel_type": "report",
  "sections": [
    {"type": "narrative", "title": "Intro", "content": {"text": "Primeiro paragrafo.\n\nSegundo paragrafo.\n\nTerceiro paragrafo."}}
  ]
}
```'''

# --- Method 2: code block extraction ---
in_code_block = False
code_block_content = ""
idx = 0
while idx < len(text):
    if idx + 3 <= len(text) and text[idx:idx+3] == '```':
        if in_code_block:
            print(f"=== END of code block at index {idx} ===")
            print(f"Captured content ({len(code_block_content)} chars):")
            print(repr(code_block_content))
            print(f"\nStarts with {{: {code_block_content.strip().startswith('{')}")
            if code_block_content.strip().startswith('{'):
                try:
                    data = json.loads(code_block_content)
                    print(f"JSON parsed successfully: {data}")
                except json.JSONDecodeError as e:
                    print(f"JSON parse error: {e}")
            in_code_block = False
            code_block_content = ""
            idx += 3
            continue
        else:
            print(f"=== START of code block at index {idx} ===")
            in_code_block = True
            idx += 3
            continue
    elif in_code_block:
        code_block_content += text[idx]
    idx += 1

print(f"\n=== Now testing Method 3 (brace scan) ===")
# Method 3: brace scan
brace_positions = [i for i, c in enumerate(text) if c == '{']
print(f"Found {len(brace_positions)} opening braces at positions: {brace_positions}")

for start in brace_positions[:3]:  # Try first 3
    print(f"\nTrying start at {start}: text[{start}] = {repr(text[start])}")
    for end in range(start + 10, min(start + 500, len(text))):
        candidate = text[start:end]
        try:
            data = json.loads(candidate)
            if isinstance(data, dict):
                print(f"  SUCCESS at end={end}!")
                print(f"  Data: {data}")
                break
        except json.JSONDecodeError:
            continue
