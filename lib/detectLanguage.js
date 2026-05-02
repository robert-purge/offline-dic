// Farsi-specific characters not present in standard Arabic
const FARSI_CHARS = /[پچژگکی]/

// Syriac Unicode block (Assyrian)
const SYRIAC = /[܀-ݏ]/

// Arabic Unicode block (covers both Arabic and Farsi)
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/

export function detectLanguage(text) {
  if (!text || !text.trim()) return 'english'
  if (SYRIAC.test(text)) return 'assyrian'
  if (FARSI_CHARS.test(text)) return 'farsi'
  if (ARABIC.test(text)) return 'arabic'
  return 'english'
}
