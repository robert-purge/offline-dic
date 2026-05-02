import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()

  if (!q || q.length < 1) {
    return NextResponse.json({ results: [] })
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('search_dictionary', {
    query: q,
    max_results: 10,
  })

  if (error) {
    console.error('Search error:', error.message)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }

  return NextResponse.json({ results: data ?? [] })
}
