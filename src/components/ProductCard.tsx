import { won } from '../supabase'
import type { Product, Rating } from '../types'

type Props = {
  product: Product
  rating?: Rating
  wished: boolean
  onOpen: () => void
  onAdd: () => void
  onWish: () => void
}

export default function ProductCard({ product: p, rating, wished, onOpen, onAdd, onWish }: Props) {
  const soldOut = p.stock <= 0
  return (
    <article className="card">
      <button className="card-img" onClick={onOpen}>
        {p.image_url && <img src={p.image_url} alt={p.pokemon_name ?? p.name} loading="lazy" />}
        {p.pokedex_no && <span className="dex">No.{String(p.pokedex_no).padStart(4, '0')}</span>}
        {soldOut && <span className="soldout">품절</span>}
        {!soldOut && p.stock <= 5 && <span className="low">{p.stock}개 남음</span>}
      </button>
      <button className={wished ? 'wish on' : 'wish'} onClick={onWish} aria-label="찜">
        {wished ? '♥' : '♡'}
      </button>
      <div className="card-body">
        <p className="card-poke">{p.pokemon_name}</p>
        <button className="card-title" onClick={onOpen}>
          {p.name}
        </button>
        <div className="card-meta">
          <strong>{won(p.price)}</strong>
          {rating && (
            <span className="stars">
              ★ {rating.avg_rating} <small>({rating.review_count})</small>
            </span>
          )}
        </div>
        <button className="btn full" disabled={soldOut} onClick={onAdd}>
          {soldOut ? '품절' : '장바구니 담기'}
        </button>
      </div>
    </article>
  )
}
