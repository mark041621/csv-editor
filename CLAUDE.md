# CLAUDE.md

必ず日本語で回答してください。
This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CSV Editor is a full-stack web application for uploading, editing, and downloading CSV files. It consists of:

- **Client**: React + Vite + TypeScript (port 5173)
- **Server**: Express + TypeScript (port 4000)

The application handles Japanese encoding (Shift_JIS, EUC-JP, ISO-2022-JP) and exports UTF-8 CSV with BOM for Excel compatibility.

## Development Commands

### Initial Setup

```powershell
# Install dependencies for both client and server
cd server; npm install; cd ../client; npm install; cd ..
```

### Running Development Servers

```powershell
# Server (from server directory)
cd server; npm run dev

# Client (from client directory)
cd client; npm run dev
```

### Building for Production

```powershell
# Server
cd server; npm run build

# Client
cd client; npm run build
```

### Testing

```powershell
# Server tests (Vitest, Node environment)
cd server; npm test

# Client tests (Vitest, jsdom environment)
cd client; npm test
```

### Code Quality

```powershell
# Linting
cd server; npm run lint    # TypeScript/JavaScript files in src
cd client; npm run lint    # TypeScript/JavaScript/React files in src

# Formatting
cd server; npm run format  # Prettier on src/**
cd client; npm run format  # Prettier on src/**
```

## Architecture

### Client Architecture (client/src/)

The client is a single-page React application in `App.tsx` that manages CSV editing state:

**State Management:**

- `rows`: Array of row objects where keys are column headers
- `headers`: Array of current column header names (sanitized, unique)
- `headerEdits`: Temporary state for in-progress header edits

**Key Features:**

- Uploads CSV via multipart/form-data to `/upload` endpoint
- Displays CSV data in an editable HTML table
- Supports cell editing, column deletion, row deletion, and header renaming
- Downloads edited CSV via `/download` endpoint (receives blob response)
- Header sanitization: empty headers become `ex1`, `ex2`, etc.; duplicates get `_1`, `_2` suffixes

### Server Architecture (server/src/)

**Entry Point: index.ts**

- Express server with CORS enabled
- Two main endpoints: `/upload` (POST) and `/download` (POST)

**Upload Flow:**

1. Receives CSV file via multer
2. Detects encoding using chardet (supports Shift_JIS, EUC-JP, ISO-2022-JP, UTF-8)
3. Decodes buffer to text using iconv-lite
4. Parses CSV with csv-parse (columns: false, relax_column_count: true)
5. Treats first row as headers, generates unique sanitized headers for all columns
6. Returns JSON: `{ rows: Array<Record<string, string>> }`

**Download Flow:**

1. Receives `{ rows: Array<object> }` in request body
2. Extracts headers from union of all row keys
3. Generates CSV with proper escaping (quotes for cells containing `"`, `,`, or `\n`)
4. Prepends UTF-8 BOM (`\uFEFF`) for Excel compatibility
5. Returns CSV as Buffer with headers: `Content-Type: text/csv; charset=utf-8`

**Utilities: parse.ts**

- `parseCsvText(text: string)`: Shared CSV parsing logic
- Returns `{ headers: string[], rows: Record<string, string>[] }`
- Handles header sanitization and empty/duplicate header naming

## Module System

- **Server**: ES modules (type: "module", .ts files with NodeNext module resolution)
- **Client**: ES modules (Vite with bundler module resolution)

## Testing Configuration

**Server (server/vitest.config.ts):**

- Environment: node
- Test files: `test/**/*.ts`
- Alias: `~` → `src/`

**Client (client/vitest.config.ts):**

- Environment: jsdom
- Test files: `src/**/*.test.tsx`, `src/**/*.test.ts`
- Globals enabled

## Important Implementation Details

### Character Encoding Handling

- Server auto-detects Japanese encodings (Shift_JIS/cp932, ISO-2022-JP, EUC-JP)
- Client and server both strip BOM characters (`\uFEFF`) from headers
- Downloads include UTF-8 BOM for Excel compatibility on Windows

### Header Normalization

- Both client and server normalize headers independently
- Empty/whitespace-only headers → `ex1`, `ex2`, ...
- Duplicate headers → append `_1`, `_2`, ... suffixes
- Client renames row object keys when headers change

### CSV Parsing

- Uses `relax_column_count: true` to handle rows with varying column counts
- Determines max columns across all rows
- Missing cells filled with empty strings
- Trailing `\r` characters stripped from cell values
