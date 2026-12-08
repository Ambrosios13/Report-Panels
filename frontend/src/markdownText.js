import React from 'react';

const SAFE_URL_RE = /^(https?:\/\/|mailto:|\/|#)/i;

/**
 * Render inline Markdown tokens (`**bold**`, `*italic*`, `` `code` ``, `[text](url)`).
 * Produces pure React nodes (no dangerouslySetInnerHTML).
 */
export function renderInlineMarkdown(input, theme) {
  if (input == null) return null;
  const text = String(input);
  const pattern = /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/g;

  const nodes = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(<strong key={`md-${key++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={`md-${key++}`}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`md-${key++}`}
          style={{
            padding: '1px 5px',
            borderRadius: 4,
            fontSize: '0.9em',
            background: theme ? `${theme.colors.border}55` : 'rgba(148, 163, 184, 0.18)',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]\n]+)\]\(([^)\s]+)\)$/.exec(token);
      if (linkMatch && SAFE_URL_RE.test(linkMatch[2])) {
        nodes.push(
          <a
            key={`md-${key++}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: theme?.colors?.primary || '#3b82f6',
              textDecoration: 'underline',
            }}
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(linkMatch ? linkMatch[1] : token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : text;
}

/**
 * Render block Markdown (headings, lists, blockquotes, fenced code, paragraphs) as React elements.
 */
export function renderMarkdown(input, theme) {
  if (input == null) return null;
  const text = String(input).replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const blocks = [];
  let i = 0;
  let key = 0;

  const textColor = theme?.colors?.text || 'inherit';
  const mutedColor = theme?.colors?.textMuted || '#94a3b8';
  const borderColor = theme?.colors?.border || '#334155';
  const primaryColor = theme?.colors?.primary || '#3b82f6';

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(
        <pre
          key={`blk-${key++}`}
          style={{
            margin: '0 0 12px 0',
            padding: '12px 14px',
            borderRadius: 8,
            overflowX: 'auto',
            fontSize: 12,
            lineHeight: 1.6,
            background: `${borderColor}35`,
            border: `1px solid ${borderColor}`,
            color: textColor,
          }}
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Markdown pipe table
    if (
      i + 1 < lines.length &&
      lines[i].includes('|') &&
      /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{0,}:?\s*\|?\s*$/.test(lines[i + 1])
    ) {
      const splitRow = (rowLine) => {
        let s = rowLine.trim();
        if (s.startsWith('|')) s = s.slice(1);
        if (s.endsWith('|')) s = s.slice(0, -1);
        return s.split('|').map(c => c.trim());
      };
      const headers = splitRow(lines[i]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          key={`blk-${key++}`}
          style={{
            overflowX: 'auto',
            borderRadius: 8,
            border: `1px solid ${borderColor}`,
            margin: '0 0 12px 0',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    style={{
                      padding: '10px 14px',
                      textAlign: 'left',
                      fontSize: 11,
                      fontWeight: 700,
                      color: primaryColor,
                      borderBottom: `2px solid ${borderColor}`,
                      background: `${primaryColor}10`,
                    }}
                  >
                    {renderInlineMarkdown(h, theme)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((cells, rIdx) => (
                <tr key={rIdx} style={{ borderTop: `1px solid ${borderColor}60` }}>
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      style={{
                        padding: '9px 14px',
                        color: textColor,
                      }}
                    >
                      {renderInlineMarkdown(cells[cIdx] ?? '', theme)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line.trim());
    if (headingMatch) {
      const level = headingMatch[1].length;
      const Tag = level <= 2 ? 'h4' : level === 3 ? 'h5' : 'h6';
      blocks.push(
        <Tag
          key={`blk-${key++}`}
          style={{
            fontSize: level === 1 ? 17 : level === 2 ? 15 : 14,
            fontWeight: 700,
            color: textColor,
            margin: '12px 0 6px 0',
            lineHeight: 1.4,
          }}
        >
          {renderInlineMarkdown(headingMatch[2], theme)}
        </Tag>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`blk-${key++}`}
          style={{
            margin: '0 0 12px 0',
            padding: '6px 14px',
            borderLeft: `3px solid ${primaryColor}`,
            color: mutedColor,
            fontStyle: 'italic',
            lineHeight: 1.7,
          }}
        >
          {renderInlineMarkdown(quoteLines.join(' '), theme)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul
          key={`blk-${key++}`}
          style={{
            margin: '0 0 12px 0',
            paddingLeft: 20,
            color: textColor,
            fontSize: 14,
            lineHeight: 1.75,
          }}
        >
          {items.map((item, idx) => (
            <li key={idx} style={{ marginBottom: 4 }}>
              {renderInlineMarkdown(item, theme)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol
          key={`blk-${key++}`}
          style={{
            margin: '0 0 12px 0',
            paddingLeft: 20,
            color: textColor,
            fontSize: 14,
            lineHeight: 1.75,
          }}
        >
          {items.map((item, idx) => (
            <li key={idx} style={{ marginBottom: 4 }}>
              {renderInlineMarkdown(item, theme)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive non-block lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !(
        i + 1 < lines.length &&
        lines[i].includes('|') &&
        /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{0,}:?\s*\|?\s*$/.test(lines[i + 1])
      ) &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }

    blocks.push(
      <p
        key={`blk-${key++}`}
        style={{
          fontSize: 14,
          color: textColor,
          lineHeight: 1.85,
          margin: 0,
          whiteSpace: 'pre-wrap',
        }}
      >
        {renderInlineMarkdown(paraLines.join('\n'), theme)}
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {blocks}
    </div>
  );
}

/**
 * Convert a generated panel dashboard structure into a clean Markdown document.
 */
export function panelToMarkdown(panels, sections = [], documentMeta = null) {
  const lines = [];
  lines.push(`# ${panels?.title || 'Painel Gerado'}`);
  if (panels?.subtitle) {
    lines.push(`_${panels.subtitle}_`);
  }
  if (documentMeta?.name) {
    lines.push('');
    lines.push(`**Fonte:** ${documentMeta.name}${documentMeta.processedAt ? ` · ${documentMeta.processedAt}` : ''}`);
  }
  if (panels?.introduction) {
    lines.push('');
    lines.push(panels.introduction);
  }
  if (panels?.key_takeaway) {
    lines.push('');
    lines.push(`> **Destaque principal:** ${panels.key_takeaway}`);
  }

  for (const section of sections) {
    const title = section.title || section.type;
    lines.push('');
    lines.push(`## ${title}`);
    if (section.takeaway) {
      lines.push(`*${section.takeaway}*`);
      lines.push('');
    }

    const content = section.content || {};
    if (content.intro) {
      lines.push(content.intro);
      lines.push('');
    }
    if (section.type === 'narrative' && content.text) {
      lines.push(content.text);
    } else if (section.type === 'list' && (!Array.isArray(content.data) || content.data.length === 0) && content.text) {
      lines.push(content.text);
    } else if (section.type === 'quote' && content.text) {
      lines.push(`> "${content.text}"${content.author ? ` — **${content.author}**` : ''}`);
    } else if (section.type === 'table' && Array.isArray(content.data) && content.data.length > 0) {
      const headers = Array.isArray(content.headers) && content.headers.length > 0
        ? content.headers
        : Object.keys(content.data[0]);
      lines.push(`| ${headers.join(' | ')} |`);
      lines.push(`| ${headers.map(() => '---').join(' | ')} |`);
      for (const row of content.data) {
        lines.push(`| ${headers.map(h => String(row?.[h] ?? '')).join(' | ')} |`);
      }
    } else if (Array.isArray(content.data)) {
      if (content.description) {
        lines.push(content.description);
        lines.push('');
      }
      for (const item of content.data) {
        if (typeof item === 'string') {
          lines.push(`- ${item}`);
        } else if (item && typeof item === 'object') {
          const label = item.label || item.name || item.title || item.text || '';
          const value = item.value !== undefined ? `${item.value}${item.unit ? ` ${item.unit}` : ''}` : '';
          const datePrefix = item.date ? `**${item.date}** — ` : '';
          const desc = item.description || item.context ? `: ${item.description || item.context}` : '';
          const main = [label, value].filter(Boolean).join(': ');
          lines.push(`- ${datePrefix}${main}${desc}`);
        }
      }
    }
    if (content.source_text) {
      lines.push('');
      lines.push('<details><summary>Trecho original</summary>');
      lines.push('');
      lines.push(content.source_text);
      lines.push('');
      lines.push('</details>');
    }
  }

  lines.push('');
  return lines.join('\n');
}
