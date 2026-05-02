import { render, screen } from '@testing-library/react'
import WordCard from '../../components/WordCard'

const entry = {
  word: 'water',
  definition: 'A clear liquid that forms the seas, lakes, and rivers.',
  part_of_speech: 'noun',
  translations: [
    { language: 'assyrian', translation: 'ܡܝܐ', status: 'approved' },
    { language: 'arabic',   translation: 'ماء',  status: 'approved' },
    { language: 'farsi',    translation: 'آب',   status: 'approved' },
  ],
}

test('renders the English word and definition', () => {
  render(<WordCard entry={entry} />)
  expect(screen.getByText('water')).toBeInTheDocument()
  expect(screen.getByText(/clear liquid/)).toBeInTheDocument()
})

test('renders all three translations', () => {
  render(<WordCard entry={entry} />)
  expect(screen.getByText('ܡܝܐ')).toBeInTheDocument()
  expect(screen.getByText('ماء')).toBeInTheDocument()
  expect(screen.getByText('آب')).toBeInTheDocument()
})

test('shows "Not yet translated" for missing translations', () => {
  render(<WordCard entry={{ ...entry, translations: [] }} />)
  const missing = screen.getAllByText('Not yet translated')
  expect(missing).toHaveLength(3)
})
