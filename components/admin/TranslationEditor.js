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

function VariantRow({ variant, language, entryId, onSaved, onDelete }) {
  const [translation, setTranslation] = useState(variant.translation ?? '')
  const [notes, setNotes]             = useState(variant.notes ?? '')
  const [saving, setSaving]           = useState(false)
  const [saved, setSaved]             = useState(false)

  useEffect(() => {
    setTranslation(variant.translation ?? '')
    setNotes(variant.notes ?? '')
    setSaved(false)
  }, [variant.id])

  async function handleSave() {
    setSaving(true)
    const isNew = !variant.id
    const res = await fetch('/api/admin/translations', {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        isNew
          ? { entry_id: entryId, language, translation, notes }
          : { id: variant.id, translation, notes }
      ),
    })
    const data = await res.json()
    setSaving(false)
    setSaved(true)
    onSaved(variant._tempId ?? variant.id, data.translation)
  }

  const isNew = !variant.id
  const sourceBadge = isNew
    ? <span className="badge bg-warning text-dark" style={{ fontSize: '0.65rem' }}>New</span>
    : <span className={`badge ${variant.source === 'machine' ? 'bg-secondary' : 'bg-success'}`} style={{ fontSize: '0.65rem' }}>
        {variant.source === 'machine' ? 'Machine' : 'Human'}
      </span>

  return (
    <div className="border rounded p-3 mb-2">
      <div className="d-flex align-items-center gap-2 mb-2">
        {sourceBadge}
        <button
          className="btn btn-sm btn-outline-danger ms-auto"
          style={{ padding: '0 6px', lineHeight: '1.4' }}
          onClick={() => onDelete(variant._tempId ?? variant.id)}
        >✕</button>
      </div>
      <input
        type="text"
        dir="rtl"
        className={`form-control ${FONT_CLASS[language]} mb-2`}
        style={{ fontSize: '2rem', textAlign: 'right' }}
        value={translation}
        onChange={e => { setTranslation(e.target.value); setSaved(false) }}
        placeholder="Enter translation..."
        autoFocus={isNew}
      />
      <div className="d-flex gap-2 align-items-center">
        <input
          type="text"
          className="form-control form-control-sm"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Notes (optional)"
        />
        <button
          className={`btn btn-sm ${saved ? 'btn-success' : 'btn-primary'}`}
          style={{ minWidth: '60px' }}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? '…' : saved ? '✓' : 'Save'}
        </button>
      </div>
    </div>
  )
}

export default function TranslationEditor({ entry, language, onSaved }) {
  const [variants, setVariants] = useState([])

  useEffect(() => {
    if (!entry) return
    const langVariants = (entry.translations ?? []).filter(t => t.language === language)
    setVariants(langVariants)
  }, [entry?.id, language])

  function handleAddVariant() {
    setVariants(prev => [...prev, {
      id: null,
      _tempId: `new-${Date.now()}`,
      translation: '',
      notes: '',
      source: 'human',
      status: 'pending',
    }])
  }

  function handleVariantSaved(tempOrId, savedVariant) {
    setVariants(prev => prev.map(v =>
      (v._tempId === tempOrId || v.id === tempOrId) ? savedVariant : v
    ))
    onSaved?.('stay')
  }

  function handleDelete(tempOrId) {
    const isUnsaved = String(tempOrId).startsWith('new-')
    setVariants(prev => prev.filter(v => v._tempId !== tempOrId && v.id !== tempOrId))
    if (!isUnsaved) {
      fetch(`/api/admin/translations?id=${tempOrId}`, { method: 'DELETE' })
    }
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
        {entry.part_of_speech && <div className="word-pos">{entry.part_of_speech}</div>}
        {entry.definition && (
          <div className="p-3 bg-light rounded mt-2" style={{ fontSize: '1.1rem' }}>
            {entry.definition}
          </div>
        )}
      </div>

      <div className="flag-bar" />

      <label className="form-label fw-bold mb-2" style={{ fontSize: '0.85rem', letterSpacing: '0.1em' }}>
        {LANG_LABELS[language]} Translation
      </label>

      {variants.length === 0 && (
        <p className="text-muted" style={{ fontSize: '0.9rem' }}>No translations yet. Add one below.</p>
      )}

      {variants.map(variant => (
        <VariantRow
          key={variant._tempId ?? variant.id}
          variant={variant}
          language={language}
          entryId={entry.id}
          onSaved={handleVariantSaved}
          onDelete={handleDelete}
        />
      ))}

      <div className="d-flex gap-2 mt-2">
        <button className="btn btn-outline-primary btn-sm" onClick={handleAddVariant}>
          + Add variant
        </button>
        <button className="btn btn-outline-secondary btn-sm ms-auto" onClick={() => onSaved?.('next')}>
          Next word →
        </button>
      </div>
    </div>
  )
}
