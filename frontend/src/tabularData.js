// Strict CSV detection: quoted fields and embedded line breaks remain intact.
export function parseDelimitedText(text) {
  if (typeof text !== 'string') return null;
  for (const delimiter of [';', '\t', ',']) {
    const rows = []; let row = [], cell = '', quoted = false;
    const source = text.replace(/^\uFEFF/, '').trim();
    for (let i = 0; i < source.length; i++) {
      const c = source[i];
      if (c === '"') {
        if (quoted && source[i + 1] === '"') { cell += '"'; i++; }
        else if (quoted || !cell) quoted = !quoted;
        else cell += c;
      } else if (!quoted && (c === delimiter || c === '\n' || c === '\r')) {
        row.push(cell); cell = '';
        if (c !== delimiter) {
          if (row.some(value => value.trim())) rows.push(row);
          row = [];
          if (c === '\r' && source[i + 1] === '\n') i++;
        }
      } else cell += c;
    }
    row.push(cell); if (row.some(value => value.trim())) rows.push(row);
    if (quoted || rows.length < 3 || rows[0].length < 2 || rows.some(row => row.length !== rows[0].length)) continue;
    const headers = rows[0].map(value => value.trim());
    if (headers.some(value => !value || value.length > 100) || new Set(headers).size !== headers.length) continue;
    return { headers, data: rows.slice(1).map(row => Object.fromEntries(headers.map((key, i) => [key, row[i]]))) };
  }
  return null;
}

export function numericCell(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  let raw = value.trim();
  if (/^-?(?:\d{1,3}(?:\.\d{3})+|\d+),\d+$/.test(raw)) raw = raw.replace(/\./g, '').replace(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return null;
  const result = Number(raw);
  return Number.isFinite(result) ? result : null;
}

export const columnLabel = value => String(value).replace(/_/g, ' ').replace(/\bkg\b/gi, '(kg)').replace(/\bbrl\b/gi, '(R$)');

export function groupRecords(rows, key) {
  const groups = new Map();
  rows.forEach(row => { const label = String(row[key] ?? '').trim() || 'Não informado'; groups.set(label, (groups.get(label) || 0) + 1); });
  return [...groups].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}
