import { useState } from 'react'
import { supabase, won } from '../supabase'
import type { CartItem } from '../types'

type Props = {
  items: CartItem[]
  onClose: () => void
  onQty: (productId: number, qty: number) => void
  onOrdered: (orderId: number) => void
}

export default function CartDrawer({ items, onClose, onQty, onOrdered }: Props) {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const total = items.reduce((s, i) => s + i.product.price * i.quantity, 0)
  const shipping = total >= 50000 || total === 0 ? 0 : 3000

  const order = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    const { data, error } = await supabase.rpc('place_order', {
      p_recipient_name: name,
      p_recipient_phone: phone,
      p_shipping_address: address,
    })
    if (error) {
      setBusy(false)
      return setErr(error.message)
    }
    // order is committed; clear this user's cart (RLS limits the delete to own rows)
    const { data: auth } = await supabase.auth.getUser()
    if (auth.user) await supabase.from('cart_items').delete().eq('user_id', auth.user.id)
    setBusy(false)
    onOrdered(data as number)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>{step === 'cart' ? '장바구니' : '주문하기'}</h2>
          <button className="close" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>

        {items.length === 0 ? (
          <p className="empty">장바구니가 비어 있어요.</p>
        ) : step === 'cart' ? (
          <>
            <ul className="cart-list">
              {items.map((i) => (
                <li key={i.product_id}>
                  {i.product.image_url && <img src={i.product.image_url} alt="" />}
                  <div>
                    <p className="ci-name">{i.product.name}</p>
                    <p className="ci-price">{won(i.product.price)}</p>
                    <div className="qty small">
                      <button onClick={() => onQty(i.product_id, i.quantity - 1)}>−</button>
                      <span>{i.quantity}</span>
                      <button disabled={i.quantity >= i.product.stock} onClick={() => onQty(i.product_id, i.quantity + 1)}>
                        +
                      </button>
                    </div>
                  </div>
                  <button className="link tiny" onClick={() => onQty(i.product_id, 0)}>
                    삭제
                  </button>
                </li>
              ))}
            </ul>
            <Summary total={total} shipping={shipping} />
            <button className="btn full" onClick={() => setStep('checkout')}>
              주문하기
            </button>
          </>
        ) : (
          <form className="checkout" onSubmit={order}>
            <label>
              받는 분
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="한지우" />
            </label>
            <label>
              연락처
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="010-1234-5678" pattern="[0-9\-]{9,13}" />
            </label>
            <label>
              배송지
              <textarea required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="태초마을 1번지" rows={3} />
            </label>
            <Summary total={total} shipping={shipping} />
            <p className="hint">데모 결제입니다. 실제 결제는 이루어지지 않아요.</p>
            {err && <p className="error">{err}</p>}
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setStep('cart')}>
                뒤로
              </button>
              <button className="btn" disabled={busy}>
                {busy ? '주문 중…' : `${won(total)} 결제하기`}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  )
}

function Summary({ total, shipping }: { total: number; shipping: number }) {
  return (
    <dl className="summary">
      <div>
        <dt>상품 금액</dt>
        <dd>{won(total)}</dd>
      </div>
      <div>
        <dt>배송비</dt>
        <dd>{shipping === 0 ? '무료' : won(shipping)} <small>(5만원 이상 무료 · 데모)</small></dd>
      </div>
    </dl>
  )
}
