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
    const idx = entries.findIndex(e => e.id === selectedEntry.id)
    if (idx < entries.length - 1) setSelected(entries[idx + 1])
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <nav className="site-nav px-4 py-2 border-bottom d-flex justify-content-between align-items-center">
        <div style={{ fontWeight: 800 }}>
          ܐܬܘܪܝܐ <span style={{ color: 'var(--color-blue)' }}>Dictionary</span>
          <span className="text-muted ms-2" style={{ fontSize: '0.8rem' }}>— Admin</span>
        </div>
        <div className="d-flex gap-2 align-items-center">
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

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ width: '320px', borderRight: '1px solid var(--color-border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <WordList
            language={language}
            selectedId={selectedEntry?.id}
            onSelect={setSelected}
            onEntriesLoaded={setEntries}
          />
        </div>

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
