import React, { useState } from 'react'
import axios from 'axios'

type Row = { [k: string]: string }

export default function App() {
  const [rows, setRows] = useState<Row[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [headerEdits, setHeaderEdits] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    setLoading(true)
    try {
      const f = e.target.files?.[0]
      if (!f) {
        setLoading(false)
        return
      }
      const form = new FormData()
      form.append('file', f)
      const r = await axios.post('http://localhost:4000/upload', form)
      console.log('upload response:', r)
      if (!r.data || !Array.isArray(r.data.rows)) {
        setError('Server returned unexpected data')
        setRows([])
        setHeaders([])
      } else {
        // Normalize rows: trim strings and remove trailing CR, and normalize header BOM
        const rawRows: Row[] = r.data.rows.map((row: any) => {
          const out: Row = {}
          Object.keys(row).forEach((k) => {
            const normKey = k.replace(/\uFEFF/g, '')
            const v = row[k]
            out[normKey] = (v == null) ? '' : String(v).replace(/\r$/,'').trim()
          })
          return out
        })
        // Build headers as the union of keys across all rows (not just the first row)
        const allKeys = Array.from(new Set(rawRows.flatMap((r: Row) => Object.keys(r))))

        // Sanitize and fill missing/empty header names with ex1, ex2, ...
        const sanitized: string[] = []
        let exCounter = 1
        const used = new Set<string>()

        const renameKeyInRows = (oldKey: string, newKey: string) => {
          rawRows.forEach(r => {
            if (Object.prototype.hasOwnProperty.call(r, oldKey)) {
              // only set if value exists; preserve existing values
              r[newKey] = r[oldKey]
              delete r[oldKey]
            }
          })
        }

        for (let k of allKeys) {
          const trimmed = String(k).replace(/\uFEFF/g, '').trim()
          let finalKey = trimmed
          if (!trimmed) {
            // find unused exN
            while (used.has(`ex${exCounter}`)) exCounter++
            finalKey = `ex${exCounter}`
            exCounter++
            // rename empty-key values to the generated key
            renameKeyInRows(k, finalKey)
          } else {
            // avoid duplicates: if already used, append suffix _1, _2...
            let base = finalKey
            let suffix = 1
            while (used.has(finalKey)) {
              finalKey = `${base}_${suffix++}`
            }
            if (finalKey !== k) {
              // if sanitized/renamed key differs from original, rename in rows
              renameKeyInRows(k, finalKey)
            }
          }
          used.add(finalKey)
          sanitized.push(finalKey)
        }

  setRows(rawRows)
  setHeaders(sanitized)
  setHeaderEdits(sanitized.slice())
        // keep raw response for debug
        console.log('normalized rows:', rawRows)
      }
    } catch (err: any) {
      console.error('upload error', err)
      // If server returned JSON error body, use it
      const serverMsg = err?.response?.data?.error
      setError(serverMsg ?? err?.message ?? String(err))
    } finally {
      setLoading(false)
    }
  }

  const updateCell = (rIdx: number, key: string, value: string) => {
    const copy = rows.map((r, i) => (i === rIdx ? { ...r, [key]: value } : r))
    setRows(copy)
  }

  const commitHeaderEdit = (idx: number) => {
    const edits = headerEdits.slice()
    const newRaw = (edits[idx] ?? '').replace(/\uFEFF/g, '').trim()
    const oldKey = headers[idx]
    if (newRaw === oldKey || newRaw === '') {
      // revert edit if empty or unchanged
      edits[idx] = headers[idx]
      setHeaderEdits(edits)
      return
    }
    // ensure uniqueness among headers (excluding this index)
    let finalKey = newRaw
    let suffix = 1
    while (headers.some((h, i) => i !== idx && h === finalKey)) {
      finalKey = `${newRaw}_${suffix++}`
    }

    // apply rename to headers and rows
    const newHeaders = headers.map((h, i) => (i === idx ? finalKey : h))
    const newRows = rows.map(r => {
      const copy = { ...r }
      if (Object.prototype.hasOwnProperty.call(copy, oldKey)) {
        copy[finalKey] = copy[oldKey]
        delete copy[oldKey]
      }
      return copy
    })

    edits[idx] = finalKey
    setHeaderEdits(edits)
    setHeaders(newHeaders)
    setRows(newRows)
  }

  const handleHeaderChange = (idx: number, value: string) => {
    const edits = headerEdits.slice()
    edits[idx] = value
    setHeaderEdits(edits)
  }

  const deleteCol = (key: string) => {
    setRows(rows.map(r => {
      const copy = { ...r }
      delete copy[key]
      return copy
    }))
    const newHeaders = headers.filter(h => h !== key)
    setHeaders(newHeaders)
    setHeaderEdits(newHeaders.slice())
  }

  const deleteRow = (idx: number) => {
    setRows(rows.filter((_, i) => i !== idx))
  }

  const download = async () => {
    const r = await axios.post('http://localhost:4000/download', { rows }, { responseType: 'blob' })
    const url = URL.createObjectURL(new Blob([r.data]))
    const a = document.createElement('a')
    a.href = url
    a.download = 'edited.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="container">
      <h1>CSV Editor</h1>

      <div className="upload-section">
        <div className="file-input-wrapper">
          <input type="file" accept=".csv" onChange={handleFile} id="file-upload" />
          <label htmlFor="file-upload" className="file-input-label">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="12" y1="18" x2="12" y2="12"></line>
              <line x1="9" y1="15" x2="15" y2="15"></line>
            </svg>
            CSVファイルを選択
          </label>
        </div>
        {loading && <div className="loading-message">読み込み中...</div>}
        {error && <div className="error-message">エラー: {error}</div>}
      </div>

      {rows.length > 0 && (
        <>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  {headers.map((h, idx) => (
                    <th key={h}>
                      <div className="header-button-group">
                        <input
                          value={headerEdits[idx] ?? h}
                          onChange={e => handleHeaderChange(idx, e.target.value)}
                          onBlur={() => commitHeaderEdit(idx)}
                          onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                        />
                        <button onClick={() => deleteCol(h)}>削除</button>
                      </div>
                    </th>
                  ))}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {headers.map(h => (
                      <td key={h}>
                        <input value={row[h] ?? ''} onChange={e => updateCell(i, h, e.target.value)} />
                      </td>
                    ))}
                    <td>
                      <button onClick={() => deleteRow(i)}>行削除</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="download-section">
            <button className="download-button" onClick={download}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
              </svg>
              CSV ダウンロード
            </button>
          </div>
        </>
      )}
    </div>
  )
}
