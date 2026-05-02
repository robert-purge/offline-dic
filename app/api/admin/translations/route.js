import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

async function getUser(supabase) {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function POST(request) {
  const supabase = await createClient()
  const user = await getUser(supabase)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { entry_id, language, translation, notes } = await request.json()

  if (!entry_id || !language) {
    return NextResponse.json({ error: 'entry_id and language are required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('translations')
    .insert({
      entry_id,
      language,
      translation: translation?.trim() || null,
      notes: notes?.trim() || null,
      translator_id: user.id,
      source: 'human',
      status: translation?.trim() ? 'submitted' : 'pending',
    })
    .select()
    .single()

  if (error) {
    console.error('Translation insert error:', error.message)
    return NextResponse.json({ error: 'Failed to save translation' }, { status: 500 })
  }

  return NextResponse.json({ translation: data })
}

export async function PATCH(request) {
  const supabase = await createClient()
  const user = await getUser(supabase)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, translation, notes } = await request.json()

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('translations')
    .update({
      translation: translation?.trim() || null,
      notes: notes?.trim() || null,
      source: 'human',
      translator_id: user.id,
      status: translation?.trim() ? 'submitted' : 'pending',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Translation update error:', error.message)
    return NextResponse.json({ error: 'Failed to update translation' }, { status: 500 })
  }

  return NextResponse.json({ translation: data })
}

export async function DELETE(request) {
  const supabase = await createClient()
  const user = await getUser(supabase)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  const { error } = await supabase
    .from('translations')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Translation delete error:', error.message)
    return NextResponse.json({ error: 'Failed to delete translation' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
