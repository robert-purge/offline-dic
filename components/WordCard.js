'use client'


const LANG_CONFIG = {
  assyrian: { label: 'Assyrian', labelClass: 'lang-label-assyrian', textClass: 'font-assyrian translation-assyrian' },
  arabic:   { label: 'Arabic',   labelClass: 'lang-label-arabic',   textClass: 'font-arabic translation-arabic' },
  farsi:    { label: 'Farsi',    labelClass: 'lang-label-farsi',     textClass: 'font-farsi translation-farsi' },
}

function AudioButton({ url }) {
  function handlePlay() {
    const audio = new Audio(url)
    audio.onerror = (e) => console.warn('Audio load error:', e, url)
    audio.oncanplay = () => console.log('Audio ready, playing:', url)
    audio.play().then(() => console.log('Playing')).catch(err => console.warn('Play rejected:', err))
  }

  return (
    <button
      onClick={handlePlay}
      title="Play pronunciation"
      style={{
        background: 'none', border: 'none', cursor: 'pointer',
        padding: '0 4px', fontSize: '0.9rem', opacity: 0.7,
        lineHeight: 1,
      }}
    >▶</button>
  )
}

export default function WordCard({ entry }) {
  const { word, definition, part_of_speech, translations = [] } = entry

  function getTranslations(lang) {
    return translations.filter(t => t.language === lang && t.translation)
  }

  return (
    <div className="word-detail">
      <div className="row g-3">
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

        <div className="col-12 col-md-7">
          <div className="d-flex flex-column gap-2">
            {Object.entries(LANG_CONFIG).map(([lang, cfg]) => {
              const langTranslations = getTranslations(lang)
              return (
                <div key={lang} className="p-3 bg-white border rounded-3">
                  <div className={`lang-label ${cfg.labelClass}`}>{cfg.label}</div>
                  {langTranslations.length > 0 ? (
                    <div className="d-flex flex-column gap-2">
                      {langTranslations.map((t, i) => (
                        <div key={t.id ?? i}>
                          <div className="d-flex align-items-center gap-1">
                            <span className={cfg.textClass}>{t.translation}</span>
                            {t.audio_url && <AudioButton url={t.audio_url} />}
                          </div>
                          {t.phonetic && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--color-muted)', fontFamily: 'monospace' }}>
                              {t.phonetic}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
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
