'use client'

const ROWS = [
  ['ܐ','ܒ','ܓ','ܕ','ܗ','ܘ','ܙ','ܚ','ܛ','ܝ'],
  ['ܟ','ܠ','ܡ','ܢ','ܣ','ܥ','ܦ','ܨ','ܩ','ܪ'],
  ['ܫ','ܬ','ܑ','ܴ','ܵ','ܶ','ܷ','ܸ','ܹ','ܺ'],
]

export default function AssyrianKeyboard({ onKey }) {
  return (
    <div className="osk-panel">
      {ROWS.map((row, ri) => (
        <div key={ri} className="kb-row">
          {row.map((char) => (
            <button
              key={char}
              type="button"
              className="kb-key"
              onMouseDown={(e) => {
                e.preventDefault()
                onKey(char)
              }}
            >
              <span className="kb-char font-assyrian" style={{ fontSize: '1.2rem' }}>
                {char}
              </span>
            </button>
          ))}
          {ri === 2 && (
            <button
              type="button"
              className="kb-key kb-wide"
              onMouseDown={(e) => { e.preventDefault(); onKey('BACKSPACE') }}
            >
              ⌫
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
