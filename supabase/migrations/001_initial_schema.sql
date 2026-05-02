-- APPLY THIS FILE: Supabase Dashboard → SQL Editor → paste → Run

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
  ON translations FOR SELECT
  USING (
    status = 'approved'
    OR auth.uid() IS NOT NULL
  );

-- Authenticated: write translations
CREATE POLICY "translations_auth_insert"
  ON translations FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (translator_id IS NULL OR translator_id = auth.uid())
  );

CREATE POLICY "translations_auth_update"
  ON translations FOR UPDATE
  USING (
    auth.uid() = translator_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    auth.uid() = translator_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Profiles: users manage their own row
CREATE POLICY "profiles_own_select"
  ON profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_own_update"
  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "profiles_own_insert"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Unique constraint for entry upserts (seed script)
ALTER TABLE entries ADD CONSTRAINT entries_word_pos_unique UNIQUE (word, part_of_speech);

-- Multiple translation variants allowed per (entry_id, language)
-- source distinguishes machine-generated from human-written translations
ALTER TABLE translations ADD COLUMN source TEXT NOT NULL DEFAULT 'human'
  CHECK (source IN ('human', 'machine'));

-- Translators and admins can delete their own translation variants
CREATE POLICY "translations_auth_delete"
  ON translations FOR DELETE
  USING (
    auth.uid() = translator_id
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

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
  IF query IS NULL OR btrim(query) = '' THEN
    RETURN;
  END IF;
  query := btrim(query);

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
$$ LANGUAGE plpgsql
   SECURITY DEFINER
   SET search_path = public, pg_catalog;
