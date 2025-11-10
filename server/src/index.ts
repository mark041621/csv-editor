import express, { Request } from 'express';
import cors from 'cors';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import chardet from 'chardet';
import iconv from 'iconv-lite';

type MulterFile = {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

type MulterRequest = Request & { file?: MulterFile };

const app = express();
const upload = multer();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.post('/upload', upload.single('file'), (req: MulterRequest, res) => {
  // Upload endpoint
  if (!req.file) {
    console.warn('No file on request');
    return res.status(400).json({ error: 'file required' });
  }
  try {
  // Detect encoding (if possible) and decode accordingly so Shift_JIS/cp932 files are handled correctly.
  // chardet returns e.g. 'SHIFT_JIS', 'UTF-8', 'ISO-2022-JP'
  const detected = chardet.detect(req.file.buffer) as string | null;
    const detectedNormalized = detected ? detected.toLowerCase() : 'utf-8';
    // Map some common labels to iconv-lite encodings
    let iconvEncoding = 'utf-8';
    if (detectedNormalized.includes('shift_jis') || detectedNormalized.includes('shift-jis') || detectedNormalized.includes('sjis') || detectedNormalized.includes('cp932') || detectedNormalized.includes('ms932')) {
      iconvEncoding = 'shift_jis';
    } else if (detectedNormalized.includes('iso-2022-jp') || detectedNormalized.includes('iso2022-jp')) {
      iconvEncoding = 'ISO-2022-JP';
    } else if (detectedNormalized.includes('euc-jp') || detectedNormalized.includes('eucjp')) {
      iconvEncoding = 'EUC-JP';
    } else {
      iconvEncoding = 'utf-8';
    }

    // Decode buffer using the chosen encoding
    const text = iconv.decode(req.file.buffer, iconvEncoding);

  // Detected encoding info is available in `detected` and `iconvEncoding` if needed

    // Use tolerant parse options but parse as arrays so we can detect extra columns
    const raw = parse(text, { columns: false, skip_empty_lines: true, bom: true, relax_column_count: true }) as any[][];
  // parsed raw rows available in `raw`

    if (!Array.isArray(raw) || raw.length === 0) {
      return res.json({ rows: [] });
    }

    // Treat first row as header row (similar to columns: true behavior)
    const headerRow = raw[0].map((h: any) => (h == null ? '' : String(h)));

    // Determine max columns across all rows so we can generate placeholders for extra columns
    const maxCols = Math.max(...raw.map(r => (Array.isArray(r) ? r.length : 0)));

    const finalHeaders: string[] = [];
    const used = new Set<string>();
    let exCounter = 1;

    // Build unique, sanitized headers for every column index
    for (let i = 0; i < maxCols; i++) {
      let h = (headerRow[i] ?? '').replace(/\uFEFF/g, '').trim();
      if (!h) {
        // generate exN name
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

    // Convert body rows to objects keyed by finalHeaders
    const rows = raw.slice(1).map((r: any[]) => {
      const obj: any = {};
      for (let i = 0; i < finalHeaders.length; i++) {
        const v = (Array.isArray(r) && r[i] != null) ? String(r[i]).replace(/\r$/,'').trim() : '';
        obj[finalHeaders[i]] = v;
      }
      return obj;
    });

    res.json({ rows });
  } catch (err: any) {
    console.error('Error parsing uploaded CSV:', err && (err.stack || err));
    // return detailed error for debugging (development only)
    res.status(500).json({ error: err?.message ?? String(err) });
  }
});

app.post('/download', (req, res) => {
  // Expect body: { rows: Array<object> }
  const { rows } = req.body;
  if (!rows || !Array.isArray(rows)) return res.status(400).json({ error: 'rows required' });
  const headers = Array.from(new Set(rows.flatMap((r: any) => Object.keys(r))));

  const escapeCell = (s: any) => {
    const str = (s ?? '').toString();
    if (/[",\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  };

  const csv = [headers.join(',')].concat(
    rows.map((r: any) => headers.map((h: string) => escapeCell(r[h])).join(','))
  ).join('\n');

  // Prepend UTF-8 BOM so Excel on Windows recognizes UTF-8 encoded CSV and avoids garbled Japanese
  const BOM = '\uFEFF';
  const csvWithBOM = BOM + csv;
  res.setHeader('Content-Disposition', 'attachment; filename="edited.csv"');
  // Explicitly set charset to UTF-8
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  // Send as Buffer to ensure the exact bytes (including BOM) are sent
  res.send(Buffer.from(csvWithBOM, 'utf8'));
});

// Generic error handler to capture middleware errors (e.g. multer errors)
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Unhandled error:', err && (err.stack || err));
  try {
    res.status(500).json({ error: err?.message ?? String(err) });
  } catch (e) {
    // If headers already sent or JSON fails, fallback to plain text
    console.error('Error sending error response', e);
    if (!res.headersSent) {
      res.status(500).send(String(err));
    }
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server listening on ${port}`));
