#!/usr/bin/env python3
"""Debug do parser multiline."""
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

print(f"Input length: {len(text)}")

# Test the character-by-character approach
in_code_block = False
code_block_content = ""
idx = 0
while idx < len(text):
    if idx + 3 <= len(text) and text[idx:idx+3] == '```':
        if in_code_block:
            print(f"END code block at pos {idx}")
            print(f"Content captured: {repr(code_block_content[:100])}...")
            print(f"Content starts with {{: {code_block_content.strip().startswith('{')}")
            if code_block_content.strip().startswith('{'):
                try:
                    data = json.loads(code_block_content)
                    print(f"JSON parsed successfully: {data}")
                    break
                except json.JSONDecodeError as e:
                    print(f"JSON parse error: {e}")
            in_code_block = False
            code_block_content = ""
            idx += 3
            continue
        else:
            print(f"START code block at pos {idx}")
            in_code_block = True
            idx += 3
            continue
    elif in_code_block:
        code_block_content += char  # Wait, 'char' is undefined!
    idx += 1

print(f"\nFinal code_block_content length: {len(code_block_content)}")
