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
