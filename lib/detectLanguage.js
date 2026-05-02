const FARSI_CHARS = /[پچژگکی]/

const SYRIAC = /[܀-ݏ]/

// U+FEFE ends the last sub-range to exclude U+FEFF (BOM / Zero-Width No-Break Space)
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻾]/

export function detectLanguage(text) {
  if (!text || !text.trim()) return 'english'
  if (SYRIAC.test(text)) return 'assyrian'
  if (FARSI_CHARS.test(text)) return 'farsi'
  if (ARABIC.test(text)) return 'arabic'
  return 'english'
}
