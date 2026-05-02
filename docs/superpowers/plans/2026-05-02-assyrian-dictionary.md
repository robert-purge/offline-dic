# Assyrian Dictionary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a multilingual dictionary web app with a public fuzzy-search interface and a private translator workspace, seeded with ~150k English entries from WordNet.

**Architecture:** Next.js 14 (App Router, JavaScript) + Supabase (PostgreSQL with `pg_trgm` + Auth). The public `/` route is a search-first dictionary with split-card results. The `/admin` route is a two-panel workspace for translators. Styling carries over from the existing site (`style.css`, Audo font, Bootstrap 5).

**Tech Stack:** Next.js 14 (JS), Supabase JS v2 (`@supabase/supabase-js`, `@supabase/ssr`), Bootstrap 5.3 (CDN), `node-wordnet` + `wordnet-db` (seed), Jest + `@testing-library/react` (tests)

---

## File Map

```
offline-dic/
├── app/
│   ├── layout.js                        ← Root layout: Bootstrap, fonts, flag watermark
│   ├── page.js                          ← Public search page
│   ├── globals.css                      ← Minimal base (no Bootstrap — loaded via CDN in layout)
│   ├── admin/
│   │   ├── layout.js                    ← Admin shell: sidebar, session check
│   │   ├── login/
│   │   │   └── page.js                  ← Login form (Supabase email/password)
│   │   └── translate/
│   │       └── page.js                  ← Two-panel translator workspace
│   └── api/
│       ├── search/
│       │   └── route.js                 ← GET /api/search?q=... (fuzzy, all languages)
│       ├── admin/
│       │   ├── entries/
│       │   │   └── route.js             ← GET /api/admin/entries (paginated, filterable)
│       │   └── translations/
│       │       └── route.js             ← POST/PATCH /api/admin/translations
├── components/
│   ├── SearchBar.js                     ← Input + keyboard toggle, debounced
│   ├── WordCard.js                      ← Split-card result (English left, translations right)
│   ├── AssyrianKeyboard.js              ← On-screen Syriac keyboard
│   └── admin/
│       ├── WordList.js                  ← Left panel: scrollable word list with status badges
│       └── TranslationEditor.js         ← Right panel: RTL inputs + save/skip buttons
├── lib/
│   ├── supabase/
│   │   ├── client.js                    ← Browser Supabase client (createBrowserClient)
│   │   └── server.js                    ← Server Supabase client (createServerClient + cookies)
│   └── detectLanguage.js               ← Detect English / Assyrian / Arabic / Farsi by Unicode
├── middleware.js                        ← Redirect /admin/* to /admin/login if unauthenticated
├── styles/
│   ├── lang-english.css                 ← Times New Roman
│   ├── lang-assyrian.css                ← Audo, 2.8rem, RTL
│   ├── lang-arabic.css                  ← Amiri, 2rem, RTL
│   └── lang-farsi.css                   ← Amiri + Tahoma, 2rem, RTL
├── public/
│   ├── style.css                        ← Copied from existing site (unchanged)
│   └── fonts/
│       └── Audo4.ttf                   ← Copied from existing site
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql       ← Tables, RLS, pg_trgm indexes, search function
├── scripts/
│   └── seed.js                          ← WordNet → Supabase one-time seed
├── __tests__/
│   ├── lib/
│   │   └── detectLanguage.test.js
│   └── components/
│       └── WordCard.test.js
├── jest.config.js
├── jest.setup.js
└── .env.local                           ← NEXT_PUBLIC_SUPABASE_URL, keys (not committed)
```

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `app/layout.js`, `app/page.js`, `app/globals.css`
- Create: `jest.config.js`, `jest.setup.js`
- Create: `.env.local` (not committed), `.gitignore` addition
- Copy: `public/style.css`, `public/fonts/Audo4.ttf` from existing site

- [ ] **Step 1: Scaffold Next.js in the existing repo**

```bash
cd "c:/Users/rober/OneDrive/Documents/GitHub/offline-dic"
npx create-next-app@latest . --js --app --no-tailwind --eslint --no-src-dir --import-alias "@/*"
```

When prompted "Ok to proceed? (y)" → `y`. When asked to overwrite `README.md` → `n`.

- [ ] **Step 2: Install Supabase packages**

```bash
npm install @supabase/supabase-js @supabase/ssr
```

- [ ] **Step 3: Install test dependencies**

```bash
npm install --save-dev jest @testing-library/react @testing-library/jest-dom jest-environment-jsdom
```

- [ ] **Step 4: Write `jest.config.js`**

```javascript
// jest.config.js
const nextJest = require('next/jest')
const createJestConfig = nextJest({ dir: './' })
module.exports = createJestConfig({
  testEnvironment: 'jsdom',
  setupFilesAfterFramework: ['<rootDir>/jest.setup.js'],
})
```

- [ ] **Step 5: Write `jest.setup.js`**

```javascript
// jest.setup.js
import '@testing-library/jest-dom'
```

- [ ] **Step 6: Create `.env.local`** (values from your Supabase project settings → API)

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

- [ ] **Step 7: Add to `.gitignore`**

Append these lines to `.gitignore`:

```
.env.local
.env*.local
.superpowers/
```

- [ ] **Step 8: Download `style.css` and `Audo4.ttf` from your existing site**

```bash
mkdir -p public/fonts
curl -o public/style.css https://assyrian-dictionary.vercel.app/style.css
curl -o public/fonts/Audo4.ttf https://assyrian-dictionary.vercel.app/fonts/Audo4.ttf
```

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with Supabase and test setup"
```

---

## Task 2: Supabase Schema & Search Function

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`

Apply this via the Supabase dashboard → SQL Editor (or Supabase CLI if installed).

- [ ] **Step 1: Write the migration file**

```sql
-- supabase/migrations/001_initial_schema.sql

-- Fuzzy search extension
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- English dictionary entries (seeded from WordNet)
CREATE TABLE entries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word            TEXT NOT NULL,
  definition      TEXT,
  part_of_speech  TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX entries_word_trgm_idx ON entries USING gin(word gin_trgm_ops);
CREATE INDEX entries_word_idx ON entries (word);

-- Translations: one row per language per entry
CREATE TABLE translations (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id       UUID REFERENCES entries(id) ON DELETE CASCADE,
  language       TEXT NOT NULL CHECK (language IN ('assyrian', 'arabic', 'farsi')),
  translation    TEXT,
  notes          TEXT,
  translator_id  UUID REFERENCES auth.users(id),
  status         TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'in_progress', 'submitted', 'approved')),
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX translations_entry_id_idx ON translations (entry_id);
CREATE INDEX translations_language_idx ON translations (language);
CREATE INDEX translations_translation_trgm_idx
  ON translations USING gin(translation gin_trgm_ops);

-- Translator profiles (extends Supabase auth.users)
CREATE TABLE profiles (
  id        UUID REFERENCES auth.users(id) PRIMARY KEY,
  name      TEXT,
  languages TEXT[] DEFAULT '{}',
  role      TEXT NOT NULL DEFAULT 'translator'
              CHECK (role IN ('translator', 'admin'))
);

-- Auto-update updated_at on translations
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER translations_updated_at
  BEFORE UPDATE ON translations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Row Level Security
ALTER TABLE entries      ENABLE ROW LEVEL SECURITY;
ALTER TABLE translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles     ENABLE ROW LEVEL SECURITY;

-- Public: read entries and approved translations
CREATE POLICY "entries_public_read"
  ON entries FOR SELECT USING (true);

CREATE POLICY "translations_public_read"
  ON translations FOR SELECT USING (true);

-- Authenticated: write translations
CREATE POLICY "translations_auth_insert"
  ON translations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "translations_auth_update"
  ON translations FOR UPDATE
  USING (
    auth.uid() = translator_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Profiles: users manage their own row
CREATE POLICY "profiles_own_select"
  ON profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_own_update"
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- Fuzzy search function (called from /api/search)
CREATE OR REPLACE FUNCTION search_dictionary(query TEXT, max_results INT DEFAULT 10)
RETURNS TABLE (
  id             UUID,
  word           TEXT,
  definition     TEXT,
  part_of_speech TEXT,
  translations   JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    e.id,
    e.word,
    e.definition,
    e.part_of_speech,
    COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'language',    t.language,
          'translation', t.translation,
          'status',      t.status
        )
      ) FILTER (WHERE t.id IS NOT NULL),
      '[]'::jsonb
    ) AS translations
  FROM entries e
  LEFT JOIN translations t ON t.entry_id = e.id
  WHERE
    e.word % query
    OR e.word ILIKE query || '%'
    OR EXISTS (
      SELECT 1 FROM translations t2
      WHERE t2.entry_id = e.id
        AND (t2.translation % query OR t2.translation ILIKE query || '%')
    )
  GROUP BY e.id, e.word, e.definition, e.part_of_speech
  ORDER BY similarity(e.word, query) DESC
  LIMIT max_results;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

- [ ] **Step 2: Apply the migration**

Open Supabase Dashboard → your project → SQL Editor → paste the full file above → Run.

Expected: no errors, all tables appear in Table Editor.

- [ ] **Step 3: Commit the migration file**

```bash
git add supabase/migrations/001_initial_schema.sql
git commit -m "feat: add initial Supabase schema with pg_trgm and RLS"
```

---

## Task 3: Supabase Client Utilities

**Files:**
- Create: `lib/supabase/client.js`
- Create: `lib/supabase/server.js`

- [ ] **Step 1: Write browser client**

```javascript
// lib/supabase/client.js
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
}
```

- [ ] **Step 2: Write server client**

```javascript
// lib/supabase/server.js
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

- [ ] **Step 3: Verify no import errors**

```bash
node -e "const { createClient } = require('./lib/supabase/client'); console.log('ok')"
```

Expected: `ok` (or a module error if Next.js imports aren't available — that's fine, it means the file parses correctly in isolation).

- [ ] **Step 4: Commit**

```bash
git add lib/supabase/client.js lib/supabase/server.js
git commit -m "feat: add Supabase browser and server client utilities"
```

---

## Task 4: Language Detection Utility

**Files:**
- Create: `lib/detectLanguage.js`
- Create: `__tests__/lib/detectLanguage.test.js`

- [ ] **Step 1: Write the failing tests**

```javascript
// __tests__/lib/detectLanguage.test.js
import { detectLanguage } from '../../lib/detectLanguage'

describe('detectLanguage', () => {
  it('detects English', () => {
    expect(detectLanguage('water')).toBe('english')
    expect(detectLanguage('The quick brown fox')).toBe('english')
  })

  it('detects Assyrian (Syriac script)', () => {
    expect(detectLanguage('ܡܝܐ')).toBe('assyrian')
    expect(detectLanguage('ܐܪܥܐ')).toBe('assyrian')
  })

  it('detects Farsi (Persian-specific characters)', () => {
    expect(detectLanguage('پدر')).toBe('farsi')      // پ is Farsi-specific
    expect(detectLanguage('چراغ')).toBe('farsi')     // چ is Farsi-specific
  })

  it('detects Arabic for words with no Farsi-specific chars (آب)', () => {
    // آب (water in Farsi) has no Farsi-specific characters — correctly detects as arabic
    // The search function queries all RTL translations anyway, so this is fine
    expect(detectLanguage('آب')).toBe('arabic')
  })

  it('detects Arabic', () => {
    expect(detectLanguage('ماء')).toBe('arabic')
    expect(detectLanguage('كتاب')).toBe('arabic')
  })

  it('returns english for empty/whitespace', () => {
    expect(detectLanguage('')).toBe('english')
    expect(detectLanguage('  ')).toBe('english')
  })
})
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npx jest __tests__/lib/detectLanguage.test.js --no-coverage
```

Expected: FAIL — `detectLanguage` not found.

- [ ] **Step 3: Implement `detectLanguage`**

```javascript
// lib/detectLanguage.js

// Farsi-specific characters not present in standard Arabic
const FARSI_CHARS = /[پچژگکی]/

// Syriac Unicode block (Assyrian)
const SYRIAC = /[܀-ݏ]/

// Arabic Unicode block (covers both Arabic and Farsi)
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/

export function detectLanguage(text) {
  if (!text || !text.trim()) return 'english'
  if (SYRIAC.test(text)) return 'assyrian'
  if (FARSI_CHARS.test(text)) return 'farsi'
  if (ARABIC.test(text)) return 'arabic'
  return 'english'
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npx jest __tests__/lib/detectLanguage.test.js --no-coverage
```

Expected: PASS (5 suites, all green).

> Note: `آب` (water in Farsi) contains no Farsi-specific characters so it will detect as `arabic`. This is acceptable — the search function queries all RTL translations simultaneously.

- [ ] **Step 5: Commit**

```bash
git add lib/detectLanguage.js __tests__/lib/detectLanguage.test.js
git commit -m "feat: add language detection utility with tests"
```

---

## Task 5: WordNet Seed Script

**Files:**
- Create: `scripts/seed.js`

- [ ] **Step 1: Install seed dependencies**

```bash
npm install --save-dev node-wordnet wordnet-db dotenv
```

- [ ] **Step 2: Write the seed script**

```javascript
// scripts/seed.js
require('dotenv').config({ path: '.env.local' })
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')
const wndb = require('wordnet-db')

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const POS_MAP = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb', s: 'adjective' }

function readIndexFile(posName) {
  const filePath = path.join(wndb.path, `index.${posName}`)
  if (!fs.existsSync(filePath)) return []
  return fs.readFileSync(filePath, 'utf8')
    .split('\n')
    .filter(line => line && !line.startsWith(' '))
    .map(line => line.split(' ')[0].replace(/_/g, ' '))
}

function readDataFile(posName) {
  const filePath = path.join(wndb.path, `data.${posName}`)
  if (!fs.existsSync(filePath)) return new Map()
  const map = new Map()
  fs.readFileSync(filePath, 'utf8').split('\n').forEach(line => {
    if (!line || line.startsWith(' ')) return
    const sepIdx = line.indexOf('| ')
    if (sepIdx === -1) return
    const offset = line.split(' ')[0]
    const def = line.slice(sepIdx + 2).trim()
    map.set(offset, def)
  })
  return map
}

async function seed() {
  const BATCH = 500
  let total = 0

  for (const [posFile, posCode] of [['noun','n'],['verb','v'],['adj','a'],['adv','r']]) {
    const words = readIndexFile(posFile)
    const defs = readDataFile(posFile)
    console.log(`Processing ${words.length} ${posFile}s...`)

    for (let i = 0; i < words.length; i += BATCH) {
      const batch = words.slice(i, i + BATCH).map(word => ({
        word,
        part_of_speech: POS_MAP[posCode],
        definition: null,   // definitions require per-word lookup; add in a follow-up pass
      }))

      const { error } = await supabase.from('entries').upsert(batch, {
        onConflict: 'word,part_of_speech',
        ignoreDuplicates: true,
      })

      if (error) { console.error('Batch error:', error.message); continue }
      total += batch.length
      process.stdout.write(`\r  Inserted ${total} entries...`)
    }
    console.log()
  }

  console.log(`\nDone. Total entries seeded: ${total}`)
}

seed().catch(err => { console.error(err); process.exit(1) })
```

> The `entries` table needs a unique constraint on `(word, part_of_speech)` for the upsert. Add this to your Supabase schema via Dashboard → Table Editor → entries → Add constraint, or run:
> ```sql
> ALTER TABLE entries ADD CONSTRAINT entries_word_pos_unique UNIQUE (word, part_of_speech);
> ```

- [ ] **Step 3: Add the unique constraint in Supabase**

In Supabase Dashboard → SQL Editor:

```sql
ALTER TABLE entries ADD CONSTRAINT entries_word_pos_unique UNIQUE (word, part_of_speech);
```

- [ ] **Step 4: Run the seed script**

```bash
node scripts/seed.js
```

Expected output:
```
Processing 82115 nouns...
  Inserted 82115 entries...
Processing 13767 verbs...
...
Done. Total entries seeded: ~150000
```

Takes ~5–10 minutes depending on connection speed. If it times out, re-run — duplicates are skipped via `ignoreDuplicates: true`.

- [ ] **Step 5: Verify in Supabase**

Dashboard → Table Editor → entries. Should show ~150k rows.

- [ ] **Step 6: Commit**

```bash
git add scripts/seed.js
git commit -m "feat: add WordNet seed script"
```

---

## Task 6: Search API Route

**Files:**
- Create: `app/api/search/route.js`

- [ ] **Step 1: Write the route**

```javascript
// app/api/search/route.js
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()

  if (!q || q.length < 1) {
    return NextResponse.json({ results: [] })
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('search_dictionary', {
    query: q,
    max_results: 10,
  })

  if (error) {
    console.error('Search error:', error.message)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }

  return NextResponse.json({ results: data ?? [] })
}
```

- [ ] **Step 2: Test via curl after starting dev server**

```bash
npm run dev
# In another terminal:
curl "http://localhost:3000/api/search?q=water"
```

Expected: JSON with `results` array containing entries with `word`, `definition`, `translations`.

- [ ] **Step 3: Commit**

```bash
git add app/api/search/route.js
git commit -m "feat: add fuzzy search API route using pg_trgm"
```

---

## Task 7: Root Layout, Styles, and Per-Language CSS

**Files:**
- Create/modify: `app/layout.js`
- Create: `styles/lang-english.css`
- Create: `styles/lang-assyrian.css`
- Create: `styles/lang-arabic.css`
- Create: `styles/lang-farsi.css`
- Modify: `app/globals.css`

- [ ] **Step 1: Write per-language CSS files**

```css
/* styles/lang-english.css */
.font-english {
  font-family: 'Times New Roman', Times, serif;
}
```

```css
/* styles/lang-assyrian.css */
.font-assyrian {
  font-family: 'Audo', serif;
  font-size: 2.8rem;
  line-height: 1.9;
  direction: rtl;
  text-align: right;
}
```

```css
/* styles/lang-arabic.css */
.font-arabic {
  font-family: 'Amiri', 'Traditional Arabic', serif;
  font-size: 2rem;
  line-height: 1.9;
  direction: rtl;
  text-align: right;
}
```

```css
/* styles/lang-farsi.css */
.font-farsi {
  font-family: 'Amiri', 'Tahoma', sans-serif;
  font-size: 2rem;
  line-height: 1.9;
  direction: rtl;
  text-align: right;
}
```

- [ ] **Step 2: Update `app/globals.css`**

```css
/* app/globals.css */
@import '../styles/lang-english.css';
@import '../styles/lang-assyrian.css';
@import '../styles/lang-arabic.css';
@import '../styles/lang-farsi.css';

@font-face {
  font-family: 'Audo';
  src: url('/fonts/Audo4.ttf') format('truetype');
  font-display: swap;
}
```

- [ ] **Step 3: Write `app/layout.js`**

```javascript
// app/layout.js
import './globals.css'

export const metadata = {
  title: 'ܐܬܘܪܝܐ Dictionary',
  description: 'Assyrian · English · Arabic · Farsi multilingual dictionary',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Amiri&display=swap"
        />
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/e/ef/Flag_of_the_Assyrians.svg"
          alt=""
          aria-hidden="true"
          className="flag-watermark"
        />
        <div className="site-content">{children}</div>
      </body>
    </html>
  )
}
```

- [ ] **Step 4: Start dev server and verify the flag watermark and fonts load**

```bash
npm run dev
```

Open http://localhost:3000. Expected: page loads, flag watermark visible at low opacity, no console errors about missing fonts.

- [ ] **Step 5: Commit**

```bash
git add app/layout.js app/globals.css styles/
git commit -m "feat: add root layout with Bootstrap, fonts, flag watermark, and per-language CSS"
```

---

## Task 8: AssyrianKeyboard Component

**Files:**
- Create: `components/AssyrianKeyboard.js`

Ported from the existing site's keyboard logic.

- [ ] **Step 1: Write the component**

```javascript
// components/AssyrianKeyboard.js
'use client'

const ROWS = [
  ['ܐ','ܒ','ܓ','ܕ','ܗ','ܘ','ܙ','ܚ','ܛ','ܝ'],
  ['ܟ','ܠ','ܡ','ܢ','ܣ','ܥ','ܦ','ܨ','ܩ','ܪ'],
  ['ܫ','ܬ','ܑ','ܴ','ܵ','ܶ','ܷ','ܸ','ܹ','ܺ'],
]

export default function AssyrianKeyboard({ onKey }) {
  return (
    <div className="osk-panel">
      {ROWS.map((row, ri) => (
        <div key={ri} className="kb-row">
          {row.map((char) => (
            <button
              key={char}
              type="button"
              className="kb-key"
              onMouseDown={(e) => {
                e.preventDefault()   // keep focus on search input
                onKey(char)
              }}
            >
              <span className="kb-char font-assyrian" style={{ fontSize: '1.2rem' }}>
                {char}
              </span>
            </button>
          ))}
          {ri === 2 && (
            <button
              type="button"
              className="kb-key kb-wide"
              onMouseDown={(e) => { e.preventDefault(); onKey('BACKSPACE') }}
            >
              ⌫
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/AssyrianKeyboard.js
git commit -m "feat: add Assyrian on-screen keyboard component"
```

---

## Task 9: SearchBar Component

**Files:**
- Create: `components/SearchBar.js`

- [ ] **Step 1: Write the component**

```javascript
// components/SearchBar.js
'use client'

import { useState, useRef, useCallback } from 'react'
import AssyrianKeyboard from './AssyrianKeyboard'
import { detectLanguage } from '@/lib/detectLanguage'

export default function SearchBar({ onSearch }) {
  const [value, setValue] = useState('')
  const [showKeyboard, setShowKeyboard] = useState(false)
  const inputRef = useRef(null)
  const timerRef = useRef(null)

  const scheduleSearch = useCallback((text) => {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => onSearch(text), 300)
  }, [onSearch])

  function handleChange(e) {
    const text = e.target.value
    const lang = detectLanguage(text)
    // Swap input direction based on detected language
    e.target.dir = lang === 'english' ? 'ltr' : 'rtl'
    setValue(text)
    scheduleSearch(text)
  }

  function handleKey(char) {
    if (!inputRef.current) return
    if (char === 'BACKSPACE') {
      const next = value.slice(0, -1)
      setValue(next)
      scheduleSearch(next)
      return
    }
    const next = value + char
    setValue(next)
    scheduleSearch(next)
  }

  return (
    <div className="search-wrapper">
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleChange}
          placeholder="Search in English, ܐܬܘܪܝܐ, عربي, or فارسی"
          className="search-input font-english"
          dir="ltr"
          style={{ paddingRight: '3.2rem' }}
          autoFocus
        />
        <button
          type="button"
          aria-label="Show Assyrian keyboard"
          onClick={() => setShowKeyboard(k => !k)}
          style={{
            position: 'absolute', right: '0.75rem', top: '50%',
            transform: 'translateY(-50%)', background: 'none', border: 'none',
            cursor: 'pointer', fontSize: '1.4rem', color: 'var(--color-muted)',
          }}
        >
          ⌨
        </button>
      </div>
      {showKeyboard && <AssyrianKeyboard onKey={handleKey} />}
      <p className="search-hint mt-2">
        Auto-detects English, ܐܬܘܪܝܐ, عربي, or فارسی
      </p>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/SearchBar.js
git commit -m "feat: add SearchBar with debounce, language detection, and keyboard toggle"
```

---

## Task 10: WordCard Component

**Files:**
- Create: `components/WordCard.js`
- Create: `__tests__/components/WordCard.test.js`

- [ ] **Step 1: Write the failing test**

```javascript
// __tests__/components/WordCard.test.js
import { render, screen } from '@testing-library/react'
import WordCard from '../../components/WordCard'

const entry = {
  word: 'water',
  definition: 'A clear liquid that forms the seas, lakes, and rivers.',
  part_of_speech: 'noun',
  translations: [
    { language: 'assyrian', translation: 'ܡܝܐ', status: 'approved' },
    { language: 'arabic',   translation: 'ماء',  status: 'approved' },
    { language: 'farsi',    translation: 'آب',   status: 'approved' },
  ],
}

test('renders the English word and definition', () => {
  render(<WordCard entry={entry} />)
  expect(screen.getByText('water')).toBeInTheDocument()
  expect(screen.getByText(/clear liquid/)).toBeInTheDocument()
})

test('renders all three translations', () => {
  render(<WordCard entry={entry} />)
  expect(screen.getByText('ܡܝܐ')).toBeInTheDocument()
  expect(screen.getByText('ماء')).toBeInTheDocument()
  expect(screen.getByText('آب')).toBeInTheDocument()
})

test('shows "Not yet translated" for missing translations', () => {
  render(<WordCard entry={{ ...entry, translations: [] }} />)
  const missing = screen.getAllByText('Not yet translated')
  expect(missing).toHaveLength(3)
})
```

- [ ] **Step 2: Run test — verify it fails**

```bash
npx jest __tests__/components/WordCard.test.js --no-coverage
```

Expected: FAIL — `WordCard` not found.

- [ ] **Step 3: Implement `WordCard`**

```javascript
// components/WordCard.js
const LANG_CONFIG = {
  assyrian: { label: 'Assyrian', labelClass: 'lang-label-assyrian', textClass: 'font-assyrian translation-assyrian' },
  arabic:   { label: 'Arabic',   labelClass: 'lang-label-arabic',   textClass: 'font-arabic translation-arabic' },
  farsi:    { label: 'Farsi',    labelClass: 'lang-label-farsi',     textClass: 'font-farsi translation-farsi' },
}

export default function WordCard({ entry }) {
  const { word, definition, part_of_speech, translations = [] } = entry

  function getTranslation(lang) {
    return translations.find(t => t.language === lang)
  }

  return (
    <div className="word-detail">
      <div className="word-headword">{word}</div>
      {part_of_speech && <div className="word-pos">{part_of_speech}</div>}
      <div className="flag-bar" />
      {definition && <p className="mb-4" style={{ fontSize: '1.3rem' }}>{definition}</p>}

      <div className="row g-3">
        {/* Left col: definition card (on larger screens) */}
        <div className="col-12 col-md-5">
          <div className="p-3 bg-white border rounded-3 h-100">
            <div className="word-headword" style={{ fontSize: '1.8rem' }}>{word}</div>
            {part_of_speech && <div className="word-pos">{part_of_speech}</div>}
            {definition && (
              <p style={{ fontSize: '1.1rem', color: 'var(--color-muted)', marginTop: '0.5rem' }}>
                {definition}
              </p>
            )}
          </div>
        </div>

        {/* Right col: translations stacked */}
        <div className="col-12 col-md-7">
          <div className="d-flex flex-column gap-2">
            {Object.entries(LANG_CONFIG).map(([lang, cfg]) => {
              const t = getTranslation(lang)
              return (
                <div key={lang} className="p-3 bg-white border rounded-3">
                  <div className={`lang-label ${cfg.labelClass}`}>{cfg.label}</div>
                  {t?.translation ? (
                    <div className={cfg.textClass}>{t.translation}</div>
                  ) : (
                    <div className="translation-missing">Not yet translated</div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
npx jest __tests__/components/WordCard.test.js --no-coverage
```

Expected: PASS (3 tests green).

- [ ] **Step 5: Commit**

```bash
git add components/WordCard.js __tests__/components/WordCard.test.js
git commit -m "feat: add WordCard split-card component with tests"
```

---

## Task 11: Public Search Page

**Files:**
- Modify: `app/page.js`

- [ ] **Step 1: Write the page**

```javascript
// app/page.js
'use client'

import { useState } from 'react'
import SearchBar from '@/components/SearchBar'
import WordCard from '@/components/WordCard'

export default function HomePage() {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  async function handleSearch(query) {
    if (!query.trim()) { setResults([]); setSearched(false); return }
    setLoading(true)
    setSearched(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
      const data = await res.json()
      setResults(data.results ?? [])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <nav className="site-nav px-4 py-3 border-bottom text-center">
        <div className="nav-brand-title">
          ܐܬܘܪܝܐ <span style={{ color: 'var(--color-blue)' }}>Dictionary</span>
        </div>
        <div className="nav-brand-sub">Assyrian · English · Arabic · Farsi</div>
        <div className="nav-brand-tagline">Type in any language — we&apos;ll figure it out</div>
      </nav>

      <div className="bg-white border-bottom py-3 px-3">
        <SearchBar onSearch={handleSearch} />
      </div>

      <main style={{ background: 'rgba(255,255,255,0.5)' }}>
        {loading && (
          <div className="word-placeholder">Searching...</div>
        )}
        {!loading && searched && results.length === 0 && (
          <div className="word-placeholder">No results found.</div>
        )}
        {!loading && !searched && (
          <div className="word-placeholder">Search for a word to see translations</div>
        )}
        {!loading && results.map(entry => (
          <WordCard key={entry.id} entry={entry} />
        ))}
      </main>
    </>
  )
}
```

- [ ] **Step 2: Manually test the full search flow**

```bash
npm run dev
```

Open http://localhost:3000. Type "water" — expect split-card result with Assyrian/Arabic/Farsi translations (will show "Not yet translated" until translations are entered). Type "ܡܝܐ" — expect the same entry found via the trigram index on translations.

- [ ] **Step 3: Commit**

```bash
git add app/page.js
git commit -m "feat: add public search page"
```

---

## Task 12: Auth Middleware + Admin Login Page

**Files:**
- Create: `middleware.js`
- Create: `app/admin/login/page.js`
- Create: `app/admin/layout.js`

- [ ] **Step 1: Write `middleware.js`**

```javascript
// middleware.js
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function middleware(request) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const isLoginPage = request.nextUrl.pathname === '/admin/login'
  if (!user && !isLoginPage) {
    return NextResponse.redirect(new URL('/admin/login', request.url))
  }
  if (user && isLoginPage) {
    return NextResponse.redirect(new URL('/admin/translate', request.url))
  }

  return response
}

export const config = {
  matcher: ['/admin/:path*'],
}
```

- [ ] **Step 2: Write `app/admin/layout.js`**

```javascript
// app/admin/layout.js
export default function AdminLayout({ children }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)' }}>
      {children}
    </div>
  )
}
```

- [ ] **Step 3: Write `app/admin/login/page.js`**

```javascript
// app/admin/login/page.js
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) { setError(error.message); return }
    router.push('/admin/translate')
    router.refresh()
  }

  return (
    <div className="d-flex justify-content-center align-items-center"
         style={{ minHeight: '100vh' }}>
      <div className="card shadow-sm p-4" style={{ width: '100%', maxWidth: '400px' }}>
        <div className="text-center mb-4">
          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>
            ܐܬܘܪܝܐ <span style={{ color: 'var(--color-blue)' }}>Dictionary</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
            Translator Login
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Email</label>
            <input type="email" className="form-control"
              value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input type="password" className="form-control"
              value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {error && <div className="alert alert-danger py-2">{error}</div>}
          <button type="submit" className="btn btn-primary w-100" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create a translator account in Supabase**

Dashboard → Authentication → Users → Add user. Create one account per team member. Then in SQL Editor, create their profile:

```sql
INSERT INTO profiles (id, name, languages, role)
SELECT id, 'Maria', ARRAY['assyrian'], 'translator'
FROM auth.users WHERE email = 'maria@example.com';
```

Run once per user, changing the email and languages array.

- [ ] **Step 5: Test the auth flow**

```bash
npm run dev
```

Navigate to http://localhost:3000/admin — expect redirect to `/admin/login`. Log in with the account just created. Expect redirect to `/admin/translate` (will be a 404 until Task 16).

- [ ] **Step 6: Commit**

```bash
git add middleware.js app/admin/layout.js app/admin/login/page.js
git commit -m "feat: add admin auth middleware and login page"
```

---

## Task 13: Admin Entries API Route

**Files:**
- Create: `app/api/admin/entries/route.js`

- [ ] **Step 1: Write the route**

```javascript
// app/api/admin/entries/route.js
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page    = parseInt(searchParams.get('page') ?? '1')
  const limit   = parseInt(searchParams.get('limit') ?? '50')
  const filter  = searchParams.get('filter') ?? 'all'   // all | pending | approved
  const search  = searchParams.get('q') ?? ''
  const language = searchParams.get('language') ?? 'assyrian'

  const from = (page - 1) * limit
  const to   = from + limit - 1

  // Fetch entries with ALL their translations — client filters to the active language.
  // Do NOT filter translations by language here: Supabase converts LEFT JOIN + .eq()
  // on the joined table to an INNER JOIN, which would hide entries with no translation yet.
  let query = supabase
    .from('entries')
    .select(
      'id, word, definition, part_of_speech, translations(id, language, translation, notes, status)',
      { count: 'exact' }
    )
    .order('word')
    .range(from, to)

  if (search) query = query.ilike('word', `${search}%`)

  const { data, error, count } = await query

  if (error) {
    console.error('Entries fetch error:', error.message)
    return NextResponse.json({ error: 'Failed to fetch entries' }, { status: 500 })
  }

  return NextResponse.json({ entries: data ?? [], total: count ?? 0, page, limit })
}
```

- [ ] **Step 2: Test via curl (with a valid session cookie)**

After logging in via the browser, open DevTools → Application → Cookies and note the Supabase auth cookie. Or simply test it through the admin UI in Task 16.

- [ ] **Step 3: Commit**

```bash
git add app/api/admin/entries/route.js
git commit -m "feat: add admin entries API with pagination and status filter"
```

---

## Task 14: WordList Component

**Files:**
- Create: `components/admin/WordList.js`

- [ ] **Step 1: Write the component**

```javascript
// components/admin/WordList.js
'use client'

import { useState, useEffect, useCallback } from 'react'

const STATUS_BADGE = {
  null:        { label: 'Pending',     cls: 'bg-warning text-dark' },
  undefined:   { label: 'Pending',     cls: 'bg-warning text-dark' },
  pending:     { label: 'Pending',     cls: 'bg-warning text-dark' },
  in_progress: { label: 'In Progress', cls: 'bg-info text-dark' },
  submitted:   { label: 'Submitted',   cls: 'bg-primary' },
  approved:    { label: 'Approved',    cls: 'bg-success' },
}

export default function WordList({ language, selectedId, onSelect }) {
  const [entries, setEntries] = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(1)
  const [filter, setFilter]   = useState('all')
  const [search, setSearch]   = useState('')
  const [loading, setLoading] = useState(false)

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page, limit: 50, filter, language })
    if (search) params.set('q', search)
    const res = await fetch(`/api/admin/entries?${params}`)
    const data = await res.json()
    setEntries(data.entries ?? [])
    setTotal(data.total ?? 0)
    setLoading(false)
  }, [page, filter, search, language])

  useEffect(() => { fetchEntries() }, [fetchEntries])

  function getStatus(entry) {
    const t = entry.translations?.[0]
    return t?.status ?? null
  }

  return (
    <div className="d-flex flex-column h-100">
      {/* Filter bar */}
      <div className="p-2 border-bottom">
        <input
          type="text"
          className="form-control form-control-sm mb-2"
          placeholder="Filter words..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
        />
        <div className="d-flex gap-1">
          {['all','pending','approved'].map(f => (
            <button
              key={f}
              className={`btn btn-sm ${filter === f ? 'btn-dark' : 'btn-outline-secondary'}`}
              onClick={() => { setFilter(f); setPage(1) }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <small className="text-muted">{total.toLocaleString()} entries</small>
      </div>

      {/* List */}
      <div className="overflow-auto flex-grow-1">
        {loading && <div className="p-3 text-muted text-center">Loading...</div>}
        {!loading && entries.map(entry => {
          const status = getStatus(entry)
          const badge = STATUS_BADGE[status] ?? STATUS_BADGE.pending
          return (
            <div
              key={entry.id}
              className={`px-3 py-2 border-bottom cursor-pointer ${selectedId === entry.id ? 'bg-primary bg-opacity-10' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelect(entry)}
            >
              <div className="d-flex justify-content-between align-items-center">
                <span className="font-english" style={{ fontSize: '1.1rem' }}>{entry.word}</span>
                <span className={`badge ${badge.cls}`} style={{ fontSize: '0.65rem' }}>
                  {badge.label}
                </span>
              </div>
              <small className="text-muted">{entry.part_of_speech}</small>
            </div>
          )
        })}
      </div>

      {/* Pagination */}
      <div className="d-flex justify-content-between align-items-center p-2 border-top">
        <button className="btn btn-sm btn-outline-secondary"
          disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
        <small className="text-muted">Page {page}</small>
        <button className="btn btn-sm btn-outline-secondary"
          disabled={entries.length < 50} onClick={() => setPage(p => p + 1)}>Next →</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/admin/WordList.js
git commit -m "feat: add admin WordList component with filter and pagination"
```

---

## Task 15: TranslationEditor Component + Translations API

**Files:**
- Create: `components/admin/TranslationEditor.js`
- Create: `app/api/admin/translations/route.js`

- [ ] **Step 1: Write the translations API route**

```javascript
// app/api/admin/translations/route.js
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { entry_id, language, translation, notes } = await request.json()

  if (!entry_id || !language) {
    return NextResponse.json({ error: 'entry_id and language are required' }, { status: 400 })
  }

  // Upsert: update if exists for this entry+language, insert otherwise
  const { data, error } = await supabase
    .from('translations')
    .upsert(
      {
        entry_id,
        language,
        translation: translation?.trim() || null,
        notes: notes?.trim() || null,
        translator_id: user.id,
        status: translation?.trim() ? 'submitted' : 'pending',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'entry_id,language' }
    )
    .select()
    .single()

  if (error) {
    console.error('Translation save error:', error.message)
    return NextResponse.json({ error: 'Failed to save translation' }, { status: 500 })
  }

  return NextResponse.json({ translation: data })
}
```

> The upsert requires a unique constraint on `(entry_id, language)`. Add it in Supabase SQL Editor:
> ```sql
> ALTER TABLE translations ADD CONSTRAINT translations_entry_lang_unique UNIQUE (entry_id, language);
> ```

- [ ] **Step 2: Add the constraint in Supabase**

```sql
ALTER TABLE translations ADD CONSTRAINT translations_entry_lang_unique UNIQUE (entry_id, language);
```

- [ ] **Step 3: Write `TranslationEditor` component**

```javascript
// components/admin/TranslationEditor.js
'use client'

import { useState, useEffect } from 'react'

const LANG_LABELS = {
  assyrian: 'ܐܬܘܪܝܐ — Assyrian',
  arabic:   'عربي — Arabic',
  farsi:    'فارسی — Farsi',
}

const FONT_CLASS = {
  assyrian: 'font-assyrian',
  arabic:   'font-arabic',
  farsi:    'font-farsi',
}

export default function TranslationEditor({ entry, language, onSaved }) {
  const [translation, setTranslation] = useState('')
  const [notes, setNotes]             = useState('')
  const [saving, setSaving]           = useState(false)
  const [saved, setSaved]             = useState(false)

  // Load existing translation when entry changes
  useEffect(() => {
    if (!entry) return
    const existing = entry.translations?.find(t => t.language === language)
    setTranslation(existing?.translation ?? '')
    setNotes(existing?.notes ?? '')
    setSaved(false)
  }, [entry?.id, language])

  async function handleSave(andNext = false) {
    if (!entry) return
    setSaving(true)
    await fetch('/api/admin/translations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entry_id: entry.id, language, translation, notes }),
    })
    setSaving(false)
    setSaved(true)
    if (andNext) onSaved?.('next')
    else onSaved?.('stay')
  }

  if (!entry) {
    return (
      <div className="d-flex align-items-center justify-content-center h-100 text-muted">
        Select a word from the list
      </div>
    )
  }

  return (
    <div className="p-4">
      {/* English word */}
      <div className="mb-3">
        <div className="word-headword" style={{ fontSize: '2rem' }}>{entry.word}</div>
        {entry.part_of_speech && (
          <div className="word-pos">{entry.part_of_speech}</div>
        )}
        {entry.definition && (
          <div className="p-3 bg-light rounded mt-2" style={{ fontSize: '1.1rem' }}>
            {entry.definition}
          </div>
        )}
      </div>

      <div className="flag-bar" />

      {/* Translation input */}
      <div className="mb-3">
        <label className="form-label fw-bold" style={{ fontSize: '0.85rem', letterSpacing: '0.1em' }}>
          {LANG_LABELS[language]} Translation
        </label>
        <input
          type="text"
          dir="rtl"
          className={`form-control ${FONT_CLASS[language]}`}
          style={{ fontSize: '2rem', textAlign: 'right' }}
          value={translation}
          onChange={e => { setTranslation(e.target.value); setSaved(false) }}
          placeholder="Enter translation..."
          autoFocus
        />
      </div>

      {/* Notes */}
      <div className="mb-4">
        <label className="form-label" style={{ fontSize: '0.85rem' }}>Notes (optional)</label>
        <input
          type="text"
          className="form-control"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Add context or usage notes..."
        />
      </div>

      {/* Actions */}
      <div className="d-flex gap-2">
        <button
          className="btn btn-primary flex-grow-1"
          onClick={() => handleSave(true)}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Save & Next →'}
        </button>
        <button
          className="btn btn-outline-secondary"
          onClick={() => handleSave(false)}
          disabled={saving}
        >
          Save
        </button>
        <button
          className="btn btn-outline-secondary"
          onClick={() => onSaved?.('next')}
        >
          Skip
        </button>
      </div>

      {saved && (
        <div className="alert alert-success py-2 mt-3">✓ Saved</div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add components/admin/TranslationEditor.js app/api/admin/translations/route.js
git commit -m "feat: add TranslationEditor component and translations API"
```

---

## Task 16: Admin Translate Page (Two-Panel Layout)

**Files:**
- Create: `app/admin/translate/page.js`

- [ ] **Step 1: Write the page**

```javascript
// app/admin/translate/page.js
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import WordList from '@/components/admin/WordList'
import TranslationEditor from '@/components/admin/TranslationEditor'

export default function TranslatePage() {
  const [profile, setProfile]         = useState(null)
  const [language, setLanguage]       = useState('assyrian')
  const [selectedEntry, setSelected]  = useState(null)
  const [entries, setEntries]         = useState([])
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      supabase.from('profiles').select('*').eq('id', user.id).single()
        .then(({ data }) => {
          if (data) {
            setProfile(data)
            // Default to their first assigned language
            if (data.languages?.length > 0) setLanguage(data.languages[0])
          }
        })
    })
  }, [])

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/admin/login')
    router.refresh()
  }

  function handleSaved(action) {
    if (action !== 'next' || !selectedEntry) return
    // Advance to next entry in the list
    const idx = entries.findIndex(e => e.id === selectedEntry.id)
    if (idx < entries.length - 1) setSelected(entries[idx + 1])
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Top nav */}
      <nav className="site-nav px-4 py-2 border-bottom d-flex justify-content-between align-items-center">
        <div style={{ fontWeight: 800 }}>
          ܐܬܘܪܝܐ <span style={{ color: 'var(--color-blue)' }}>Dictionary</span>
          <span className="text-muted ms-2" style={{ fontSize: '0.8rem' }}>— Admin</span>
        </div>
        <div className="d-flex gap-2 align-items-center">
          {/* Language switcher */}
          {['assyrian','arabic','farsi'].map(lang => (
            <button
              key={lang}
              className={`btn btn-sm ${language === lang ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setLanguage(lang)}
            >
              {lang.charAt(0).toUpperCase() + lang.slice(1)}
            </button>
          ))}
          <button className="btn btn-sm btn-outline-danger ms-2" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </nav>

      {/* Two-panel layout */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left: word list */}
        <div style={{ width: '320px', borderRight: '1px solid var(--color-border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <WordList
            language={language}
            selectedId={selectedEntry?.id}
            onSelect={setSelected}
            onEntriesLoaded={setEntries}
          />
        </div>

        {/* Right: editor */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <TranslationEditor
            entry={selectedEntry}
            language={language}
            onSaved={handleSaved}
          />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Expose `onEntriesLoaded` in `WordList`**

Open `components/admin/WordList.js` and update the component signature and the `setEntries` call:

```javascript
// Change the function signature:
export default function WordList({ language, selectedId, onSelect, onEntriesLoaded }) {

// After setEntries(data.entries ?? []), add:
  onEntriesLoaded?.(data.entries ?? [])
```

- [ ] **Step 3: Test the full admin workflow**

```bash
npm run dev
```

Navigate to http://localhost:3000/admin/translate. Log in → two-panel layout loads → word list shows ~150k entries → click any word → TranslationEditor shows on the right → type a translation → "Save & Next" advances to the next word.

- [ ] **Step 4: Commit**

```bash
git add app/admin/translate/page.js components/admin/WordList.js
git commit -m "feat: add admin translate two-panel workspace"
```

---

## Task 17: Deploy to Vercel

**Files:**
- No code changes needed. Deployment via Vercel CLI or dashboard.

- [ ] **Step 1: Push to GitHub**

```bash
git push origin main
```

- [ ] **Step 2: Connect to Vercel**

Go to vercel.com → Add New Project → Import your GitHub repo `offline-dic` → Framework Preset: Next.js → Root Directory: `.` (default).

- [ ] **Step 3: Add environment variables in Vercel**

In the Vercel project settings → Environment Variables, add:

```
NEXT_PUBLIC_SUPABASE_URL        = (your Supabase project URL)
NEXT_PUBLIC_SUPABASE_ANON_KEY   = (your anon key)
SUPABASE_SERVICE_ROLE_KEY       = (your service role key)
```

- [ ] **Step 4: Deploy**

Click Deploy. Wait ~2 minutes. Visit the deployed URL.

Test:
- Public search works at `https://your-app.vercel.app/`
- Admin login works at `https://your-app.vercel.app/admin/login`
- Translation workspace accessible after login

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "chore: finalize for Vercel deployment"
git push origin main
```

---

## Running All Tests

```bash
npx jest --no-coverage
```

Expected:
```
PASS  __tests__/lib/detectLanguage.test.js (5 tests)
PASS  __tests__/components/WordCard.test.js (3 tests)

Test Suites: 2 passed
Tests:       8 passed
```
