import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()

  if (!q || q.length < 1) return NextResponse.json({ results: [] })

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('search_dictionary', { query: q, max_results: 10 })

  if (error) {
    console.error('Search error:', error.message)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }

  const results = data ?? []

  // Collect all translation IDs from results to fetch pronunciations in one query
  const translationIds = results.flatMap(r =>
    (r.translations ?? []).map(t => t.id).filter(Boolean)
  )

  if (translationIds.length > 0) {
    const { data: pronData } = await supabase
      .from('pronunciations')
      .select('translation_id, phonetic, audio_url')
      .in('translation_id', translationIds)

    if (pronData?.length) {
      // Group by translation_id — take first pronunciation per translation
      const pronMap = {}
      for (const p of pronData) {
        if (!pronMap[p.translation_id]) pronMap[p.translation_id] = p
      }
      // Attach to each translation object
      for (const result of results) {
        result.translations = (result.translations ?? []).map(t => ({
          ...t,
          phonetic:  pronMap[t.id]?.phonetic  ?? null,
          audio_url: pronMap[t.id]?.audio_url ?? null,
        }))
      }
    }
  }

  return NextResponse.json({ results })
}
