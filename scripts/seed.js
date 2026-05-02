require('dotenv').config({ path: '.env.local' })
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')
const wndb = require('wordnet-db')

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const POS_MAP = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb', s: 'adjective' }

function readIndexFile(posName) {
  const filePath = path.join(wndb.path, `index.${posName}`)
  if (!fs.existsSync(filePath)) return []
  return fs.readFileSync(filePath, 'utf8')
    .split('\n')
    .filter(line => line && !line.startsWith(' '))
    .map(line => line.split(' ')[0].replace(/_/g, ' '))
}

async function seed() {
  const BATCH = 500
  let total = 0

  for (const [posFile, posCode] of [['noun','n'],['verb','v'],['adj','a'],['adv','r']]) {
    const words = readIndexFile(posFile)
    console.log(`Processing ${words.length} ${posFile}s...`)

    for (let i = 0; i < words.length; i += BATCH) {
      const batch = words.slice(i, i + BATCH).map(word => ({
        word,
        part_of_speech: POS_MAP[posCode],
        definition: null,
      }))

      const { error } = await supabase.from('entries').upsert(batch, {
        onConflict: 'word,part_of_speech',
        ignoreDuplicates: true,
      })

      if (error) { console.error('Batch error:', error.message); continue }
      total += batch.length
      process.stdout.write(`\r  Inserted ${total} entries...`)
    }
    console.log()
  }

  console.log(`\nDone. Total entries seeded: ${total}`)
}

seed().catch(err => { console.error(err); process.exit(1) })
