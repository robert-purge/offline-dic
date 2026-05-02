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

export default function WordList({ language, selectedId, onSelect, onEntriesLoaded }) {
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
    onEntriesLoaded?.(data.entries ?? [])
    setLoading(false)
  }, [page, filter, search, language])

  useEffect(() => { fetchEntries() }, [fetchEntries])

  function getStatus(entry) {
    const t = entry.translations?.find(t => t.language === language)
    return t?.status ?? null
  }

  return (
    <div className="d-flex flex-column h-100">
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

      <div className="overflow-auto flex-grow-1">
        {loading && <div className="p-3 text-muted text-center">Loading...</div>}
        {!loading && entries.map(entry => {
          const status = getStatus(entry)
          const badge = STATUS_BADGE[status] ?? STATUS_BADGE.pending
          return (
            <div
              key={entry.id}
              className={`px-3 py-2 border-bottom ${selectedId === entry.id ? 'bg-primary bg-opacity-10' : ''}`}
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
