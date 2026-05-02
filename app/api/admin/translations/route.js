import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { entry_id, language, translation, notes } = await request.json()

  if (!entry_id || !language) {
    return NextResponse.json({ error: 'entry_id and language are required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('translations')
    .upsert(
      {
        entry_id,
        language,
        translation: translation?.trim() || null,
        notes: notes?.trim() || null,
        translator_id: user.id,
        status: translation?.trim() ? 'submitted' : 'pending',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'entry_id,language' }
    )
    .select()
    .single()

  if (error) {
    console.error('Translation save error:', error.message)
    return NextResponse.json({ error: 'Failed to save translation' }, { status: 500 })
  }

  return NextResponse.json({ translation: data })
}
