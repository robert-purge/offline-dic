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
