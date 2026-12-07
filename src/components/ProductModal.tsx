import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, won } from '../supabase'
import type { Category, Product, Review } from '../types'

type Props = {
  product: Product
  category?: Category
  user: User | null
  wished: boolean
  onClose: () => void
  onAdd: (qty: number) => void
  onWish: () => void
  onReviewed: () => void
  onLoginNeeded: () => void
}

export default function ProductModal({ product: p, category, user, wished, onClose, onAdd, onWish, onReviewed, onLoginNeeded }: Props) {
  const [qty, setQty] = useState(1)
  const [reviews, setReviews] = useState<Review[]>([])
  const [rating, setRating] = useState(5)
  const [content, setContent] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  const load = async () => {
    const { data } = await supabase
      .from('reviews')
      .select('id, product_id, user_id, rating, content, created_at')
      .eq('product_id', p.id)
      .order('created_at', { ascending: false })
    setReviews(data ?? [])
  }

  useEffect(() => {
    load()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.id])

  const mine = user ? reviews.find((r) => r.user_id === user.id) : undefined

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return onLoginNeeded()
    const { error } = await supabase
      .from('reviews')
      .upsert({ product_id: p.id, user_id: user.id, rating, content: content.trim() || null }, { onConflict: 'product_id,user_id' })
    if (error) return setMsg(error.message)
    setMsg('리뷰가 등록됐어요!')
    setContent('')
    load()
    onReviewed()
  }

  const remove = async (id: number) => {
    await supabase.from('reviews').delete().eq('id', id)
    load()
    onReviewed()
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal product-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <button className="close" onClick={onClose} aria-label="닫기">
          ×
        </button>
        <div className="pm-grid">
          <div className="pm-img">{p.image_url && <img src={p.image_url} alt={p.pokemon_name ?? p.name} />}</div>
          <div className="pm-info">
            <p className="eyebrow">
              {category?.name} {p.pokedex_no && `· No.${String(p.pokedex_no).padStart(4, '0')} ${p.pokemon_name}`}
            </p>
            <h2>{p.name}</h2>
            <p className="pm-price">{won(p.price)}</p>
            <p className="pm-desc">{p.description}</p>
            <p className="pm-stock">{p.stock > 0 ? `재고 ${p.stock}개` : '품절'}</p>
            <div className="pm-actions">
              <div className="qty">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <span>{qty}</span>
                <button onClick={() => setQty((q) => Math.min(p.stock, q + 1))}>+</button>
              </div>
              <button className="btn" disabled={p.stock <= 0} onClick={() => onAdd(qty)}>
                장바구니 담기
              </button>
              <button className={wished ? 'btn ghost wish-on' : 'btn ghost'} onClick={onWish}>
                {wished ? '♥' : '♡'}
              </button>
            </div>
          </div>
        </div>

        <section className="reviews">
          <h3>리뷰 {reviews.length}개</h3>
          {user && (
            <form className="review-form" onSubmit={submit}>
              <div className="star-input">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}>
                    ★
                  </button>
                ))}
              </div>
              <input
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={mine ? '리뷰를 수정하려면 다시 작성하세요' : '한 줄 리뷰를 남겨주세요'}
                maxLength={300}
              />
              <button className="btn small">{mine ? '수정' : '등록'}</button>
            </form>
          )}
          {msg && <p className="hint">{msg}</p>}
          <ul>
            {reviews.map((r) => (
              <li key={r.id}>
                <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                <span>{r.content}</span>
                <small>
                  {r.user_id === user?.id ? '내 리뷰' : '트레이너'} · {new Date(r.created_at).toLocaleDateString('ko-KR')}
                  {r.user_id === user?.id && (
                    <button className="link tiny" onClick={() => remove(r.id)}>
                      삭제
                    </button>
                  )}
                </small>
              </li>
            ))}
            {reviews.length === 0 && <li className="empty">아직 리뷰가 없어요. 첫 리뷰를 남겨주세요!</li>}
          </ul>
        </section>
      </div>
    </div>
  )
}
