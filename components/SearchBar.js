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
