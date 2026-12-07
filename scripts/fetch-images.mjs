// Ensures product images exist in public/products before `vite build`.
// Local checkouts already have them; API-based Vercel deploys (no git) fetch them from the public GitHub repo.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const SLUGS = [
  'pikachu-plush-30', 'eevee-plush-25', 'snorlax-plush-mega', 'jigglypuff-plush',
  'charizard-figure', 'mewtwo-figure', 'gengar-figure-mini',
  'booster-box-starter', 'card-sleeve-bulbasaur', 'binder-squirtle',
  'pikachu-notebook', 'sticker-pack-gen1', 'psyduck-mug', 'lapras-cushion',
  'pikachu-cap', 'lucario-keyring', 'dragonite-backpack', 'sylveon-tumbler',
]
const BASE = 'https://raw.githubusercontent.com/jyj0710/pokemon-goods-shop/master/public/products/'

mkdirSync('public/products', { recursive: true })
for (const slug of SLUGS) {
  const path = `public/products/${slug}.jpg`
  if (existsSync(path)) continue
  const res = await fetch(BASE + slug + '.jpg')
  if (!res.ok) throw new Error(`failed to fetch ${slug}: ${res.status}`)
  writeFileSync(path, Buffer.from(await res.arrayBuffer()))
  console.log('fetched', slug)
}
