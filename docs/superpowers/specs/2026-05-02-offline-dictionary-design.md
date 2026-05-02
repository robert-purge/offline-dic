# Assyrian Dictionary — Design Spec
**Date:** 2026-05-02

## Overview

A multilingual dictionary web app with two phases:

1. **Translation phase** — a small team (2–5 people) uses an admin workspace to enter Assyrian, Arabic, and Farsi translations for ~150k English entries sourced from WordNet.
2. **Deployment phase** — the finished app is a public-facing site where anyone can search any of the four languages and see all translations together.

---

## Architecture

```
Next.js App (JavaScript)
├── /                      ← public dictionary (search + word detail)
├── /admin                 ← translator workspace (Supabase Auth required)
└── /api                   ← API routes (search, submit translation)

Supabase
├── PostgreSQL database    ← entries, translations, users
├── pg_trgm extension      ← fuzzy search across all 4 languages
└── Supabase Auth          ← email/password login for translators

Vercel                     ← hosting (same account as existing site)
```

---

## Database Schema

```sql
-- English words seeded from WordNet (~150k entries)
entries (
  id            uuid primary key,
  word          text not null,
  definition    text,
  part_of_speech text,          -- noun, verb, adjective, adverb
  created_at    timestamptz default now()
)

-- One row per language per entry
translations (
  id            uuid primary key,
  entry_id      uuid references entries(id),
  language      text not null,  -- 'assyrian' | 'arabic' | 'farsi'
  translation   text,
  notes         text,
  translator_id uuid references auth.users(id),
  status        text default 'pending',  -- pending | in_progress | submitted | approved
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
)

-- Translator profiles (extends Supabase auth.users)
profiles (
  id            uuid references auth.users(id) primary key,
  name          text,
  languages     text[],         -- e.g. ['assyrian', 'arabic']
  role          text default 'translator'  -- translator | admin
)
```

Indexes: `pg_trgm` trigram index on `entries.word` and `translations.translation` for fast fuzzy search across all languages.

Row Level Security: translators can only write to `translations`; only admins can approve entries.

---

## English Dictionary Seed

Source: **WordNet** (Princeton, public domain). A one-time Node.js seed script parses the WordNet data files and inserts all entries into the `entries` table. The `translations` table starts empty — the team fills it in through the admin workspace.

---

## Public Search UI

- Light theme, white background, flag colors (`#003DA5` blue, `#F7A800` gold, `#D21034` red)
- Centered layout: Assyrian flag watermark, site title, auto-detect search bar
- Split card result: English word + definition on the left, all three translations stacked on the right
- Fuzzy search via `pg_trgm` — works in all 4 languages simultaneously
- On-screen Assyrian keyboard (carried over from existing site — toggled by ⌨ button next to search bar)
- Bootstrap 5 + existing `style.css` carried over from current site

## Admin Translator Workspace (`/admin`)

- Login via Supabase Auth (email + password)
- Two-panel layout: filterable word list on the left, translation editor on the right
- Word list shows status badges: pending / in progress / submitted / approved
- Translators only see entries relevant to their assigned languages
- Editor shows: English word (read-only), definition (read-only), RTL translation input, optional notes field, "Save & Next" and "Skip" buttons
- Status flow: `pending → in_progress → submitted → approved`
- Admin role can approve or reject submitted translations with a note

---

## Styling & Fonts

Carried over directly from the existing site's `style.css`:

| Language | Font | Notes |
|---|---|---|
| English | Times New Roman | System font |
| Assyrian | Audo (local TTF) | Bundled at `/fonts/Audo4.ttf` |
| Arabic | Amiri (Google Fonts) | RTL, `font-size: 2rem` |
| Farsi | Amiri + Tahoma fallback | RTL, `font-size: 2rem` |

Per-language CSS files for independent font/RTL control:

```
styles/
├── globals.css
├── lang-english.css
├── lang-assyrian.css
├── lang-arabic.css
└── lang-farsi.css
```

---

## Deployment

- **Database**: Supabase (free tier) — PostgreSQL, Auth, `pg_trgm`
- **Hosting**: Vercel (free tier, existing account)
- **Environment variables**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

---

## Out of Scope (for now)

- Machine translation / auto-translate
- Community contributions (public submissions)
- Audio pronunciation
- Mobile app
