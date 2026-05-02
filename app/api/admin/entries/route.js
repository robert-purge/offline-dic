import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page    = parseInt(searchParams.get('page') ?? '1')
  const limit   = parseInt(searchParams.get('limit') ?? '50')
  const filter  = searchParams.get('filter') ?? 'all'
  const search  = searchParams.get('q') ?? ''
  const language = searchParams.get('language') ?? 'assyrian'

  const from = (page - 1) * limit
  const to   = from + limit - 1

  let query = supabase
    .from('entries')
    .select(
      'id, word, definition, part_of_speech, translations(id, language, translation, notes, status)',
      { count: 'exact' }
    )
    .order('word')
    .range(from, to)

  if (search) query = query.ilike('word', `${search}%`)

  const { data, error, count } = await query

  if (error) {
    console.error('Entries fetch error:', error.message)
    return NextResponse.json({ error: 'Failed to fetch entries' }, { status: 500 })
  }

  return NextResponse.json({ entries: data ?? [], total: count ?? 0, page, limit })
}
