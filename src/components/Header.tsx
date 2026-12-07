import type { User } from '@supabase/supabase-js'

type Props = {
  user: User | null
  cartCount: number
  view: 'shop' | 'orders'
  onView: (v: 'shop' | 'orders') => void
  onCart: () => void
  onLogin: () => void
  onLogout: () => void
}

export default function Header({ user, cartCount, view, onView, onCart, onLogin, onLogout }: Props) {
  return (
    <header className="header">
      <div className="container header-inner">
        <button className="logo" onClick={() => onView('shop')}>
          <img src="/pokeball.svg" alt="" width={28} height={28} />
          <span>포케마트</span>
        </button>
        <nav className="nav">
          <button className={view === 'shop' ? 'link active' : 'link'} onClick={() => onView('shop')}>
            쇼핑
          </button>
          {user && (
            <button className={view === 'orders' ? 'link active' : 'link'} onClick={() => onView('orders')}>
              주문내역
            </button>
          )}
          <button className="cart-btn" onClick={onCart} aria-label="장바구니">
            🛒<span className="badge">{cartCount}</span>
          </button>
          {user ? (
            <button className="btn ghost small" onClick={onLogout} title={user.email ?? ''}>
              로그아웃
            </button>
          ) : (
            <button className="btn small" onClick={onLogin}>
              로그인
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}
