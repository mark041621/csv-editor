import { parse as csvParse } from 'csv-parse/sync';

export type ParseResult = {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseCsvText(text: string): ParseResult {
  const raw = csvParse(text, { columns: false, skip_empty_lines: true, bom: true, relax_column_count: true }) as any[][];
  if (!Array.isArray(raw) || raw.length === 0) return { headers: [], rows: [] };
  const headerRow = raw[0].map((h: any) => (h == null ? '' : String(h)));
  const maxCols = Math.max(...raw.map(r => (Array.isArray(r) ? r.length : 0)));

  const finalHeaders: string[] = [];
  const used = new Set<string>();
  let exCounter = 1;
  for (let i = 0; i < maxCols; i++) {
    let h = (headerRow[i] ?? '').replace(/\uFEFF/g, '').trim();
    if (!h) {
      while (used.has(`ex${exCounter}`)) exCounter++;
      h = `ex${exCounter}`;
      exCounter++;
    } else {
      const base = h;
      let suffix = 1;
      while (used.has(h)) {
        h = `${base}_${suffix++}`;
      }
    }
    used.add(h);
    finalHeaders.push(h);
  }

  const rows = raw.slice(1).map((r: any[]) => {
    const obj: any = {};
    for (let i = 0; i < finalHeaders.length; i++) {
      const v = (Array.isArray(r) && r[i] != null) ? String(r[i]).replace(/\r$/,'').trim() : '';
      obj[finalHeaders[i]] = v;
    }
    return obj;
  });

  return { headers: finalHeaders, rows };
}
