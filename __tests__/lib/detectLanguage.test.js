import { detectLanguage } from '../../lib/detectLanguage'

describe('detectLanguage', () => {
  it('detects English', () => {
    expect(detectLanguage('water')).toBe('english')
    expect(detectLanguage('The quick brown fox')).toBe('english')
  })

  it('detects Assyrian (Syriac script)', () => {
    expect(detectLanguage('ܡܝܐ')).toBe('assyrian')
    expect(detectLanguage('ܐܪܥܐ')).toBe('assyrian')
  })

  it('detects Farsi (Persian-specific characters)', () => {
    expect(detectLanguage('پدر')).toBe('farsi')      // پ is Farsi-specific
    expect(detectLanguage('چراغ')).toBe('farsi')     // چ is Farsi-specific
  })

  it('detects Arabic for words with no Farsi-specific chars', () => {
    // آب (water in Farsi) has no Farsi-specific characters — correctly detects as arabic
    // The search function queries all RTL translations anyway, so this is fine
    expect(detectLanguage('آب')).toBe('arabic')
    expect(detectLanguage('ماء')).toBe('arabic')
    expect(detectLanguage('كتاب')).toBe('arabic')
  })

  it('returns english for empty/whitespace', () => {
    expect(detectLanguage('')).toBe('english')
    expect(detectLanguage('  ')).toBe('english')
  })
})
