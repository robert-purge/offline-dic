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
