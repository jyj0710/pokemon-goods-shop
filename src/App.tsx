import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isMissingSchema, supabase, supabaseConfigured } from './supabase'
import type { CartItem, Category, Product, Rating } from './types'
import Header from './components/Header'
import ProductCard from './components/ProductCard'
import ProductModal from './components/ProductModal'
import CartDrawer from './components/CartDrawer'
import AuthModal from './components/AuthModal'
import Orders from './components/Orders'
import SetupNotice from './components/SetupNotice'

type Sort = 'new' | 'price-asc' | 'price-desc' | 'dex'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [ratings, setRatings] = useState<Record<number, Rating>>({})
  const [cart, setCart] = useState<CartItem[]>([])
  const [wish, setWish] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [setupNeeded, setSetupNeeded] = useState(!supabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  const [category, setCategory] = useState<number | 'all' | 'wish'>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('dex')
  const [view, setView] = useState<'shop' | 'orders'>('shop')
  const [selected, setSelected] = useState<Product | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const user = session?.user ?? null

  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2400)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadCatalog = useCallback(async () => {
    if (!supabaseConfigured) return
    setLoading(true)
    const [c, p, r] = await Promise.all([
      supabase.from('categories').select('id, slug, name, description').order('sort_order'),
      supabase.from('products').select('id, category_id, slug, name, description, pokemon_name, pokedex_no, price, stock, image_url'),
      supabase.from('product_ratings').select('product_id, avg_rating, review_count'),
    ])
    const err = c.error ?? p.error ?? r.error
    if (isMissingSchema(err)) {
      setSetupNeeded(true)
    } else if (err) {
      setError(err.message)
    } else {
      setSetupNeeded(false)
      setCategories(c.data ?? [])
      setProducts(p.data ?? [])
      setRatings(Object.fromEntries((r.data ?? []).map((x) => [x.product_id, x])))
    }
    setLoading(false)
  }, [])

  const loadUserData = useCallback(async () => {
    if (!user || setupNeeded) {
      setCart([])
      setWish(new Set())
      return
    }
    const [c, w] = await Promise.all([
      supabase
        .from('cart_items')
        .select('product_id, quantity, product:products(id, category_id, slug, name, description, pokemon_name, pokedex_no, price, stock, image_url)')
        .order('added_at'),
      supabase.from('wishlists').select('product_id'),
    ])
    if (!c.error) setCart((c.data ?? []).filter((x) => x.product) as unknown as CartItem[])
    if (!w.error) setWish(new Set((w.data ?? []).map((x) => x.product_id)))
  }, [user, setupNeeded])

  useEffect(() => {
    loadCatalog()
  }, [loadCatalog])
  useEffect(() => {
    loadUserData()
  }, [loadUserData])

  const requireLogin = () => {
    if (user) return true
    setAuthOpen(true)
    return false
  }

  const addToCart = async (product: Product, qty = 1) => {
    if (!requireLogin()) return
    const existing = cart.find((c) => c.product_id === product.id)
    const quantity = Math.min((existing?.quantity ?? 0) + qty, product.stock)
    if (quantity <= 0) return notify('품절된 상품입니다')
    const { error } = await supabase
      .from('cart_items')
      .upsert({ user_id: user!.id, product_id: product.id, quantity }, { onConflict: 'user_id,product_id' })
    if (error) return notify('장바구니 담기 실패: ' + error.message)
    notify(`${product.name} 을(를) 장바구니에 담았어요`)
    loadUserData()
  }

  const setCartQty = async (productId: number, quantity: number) => {
    if (!user) return
    const q =
      quantity <= 0
        ? supabase.from('cart_items').delete().eq('user_id', user.id).eq('product_id', productId)
        : supabase.from('cart_items').update({ quantity }).eq('user_id', user.id).eq('product_id', productId)
    const { error } = await q
    if (error) notify(error.message)
    loadUserData()
  }

  const toggleWish = async (product: Product) => {
    if (!requireLogin()) return
    const has = wish.has(product.id)
    const { error } = has
      ? await supabase.from('wishlists').delete().eq('user_id', user!.id).eq('product_id', product.id)
      : await supabase.from('wishlists').insert({ user_id: user!.id, product_id: product.id })
    if (error) return notify(error.message)
    notify(has ? '찜 목록에서 뺐어요' : '찜 목록에 추가했어요')
    loadUserData()
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = products.filter((p) => {
      if (category === 'wish' && !wish.has(p.id)) return false
      if (typeof category === 'number' && p.category_id !== category) return false
      if (!q) return true
      return [p.name, p.pokemon_name, p.description].some((s) => s?.toLowerCase().includes(q))
    })
    const sorters: Record<Sort, (a: Product, b: Product) => number> = {
      new: (a, b) => b.id - a.id,
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      dex: (a, b) => (a.pokedex_no ?? 9999) - (b.pokedex_no ?? 9999) || a.id - b.id,
    }
    return [...list].sort(sorters[sort])
  }, [products, category, query, sort, wish])

  const cartCount = cart.reduce((n, c) => n + c.quantity, 0)

  return (
    <>
      <Header
        user={user}
        cartCount={cartCount}
        view={view}
        onView={setView}
        onCart={() => (requireLogin() ? setCartOpen(true) : undefined)}
        onLogin={() => setAuthOpen(true)}
        onLogout={async () => {
          await supabase.auth.signOut()
          setView('shop')
          notify('로그아웃 했어요')
        }}
      />

      {setupNeeded ? (
        <SetupNotice configured={supabaseConfigured} onRetry={loadCatalog} />
      ) : view === 'orders' && user ? (
        <Orders />
      ) : (
        <main className="container">
          <section className="hero">
            <div>
              <p className="eyebrow">POKÉ MART GOODS</p>
              <h1>
                모험에 필요한 건<br />전부 여기 있어요
              </h1>
              <p className="hero-sub">인형 · 피규어 · 카드 · 문구 · 리빙까지, 트레이너를 위한 굿즈샵</p>
            </div>
            <div className="hero-ball" aria-hidden />
          </section>

          <div className="toolbar">
            <div className="chips" role="tablist">
              <button className={category === 'all' ? 'chip active' : 'chip'} onClick={() => setCategory('all')}>
                전체
              </button>
              {categories.map((c) => (
                <button key={c.id} className={category === c.id ? 'chip active' : 'chip'} onClick={() => setCategory(c.id)}>
                  {c.name}
                </button>
              ))}
              {user && (
                <button className={category === 'wish' ? 'chip active' : 'chip'} onClick={() => setCategory('wish')}>
                  ♥ 찜
                </button>
              )}
            </div>
            <div className="filters">
              <input
                className="search"
                placeholder="포켓몬 이름, 상품명 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="dex">도감번호순</option>
                <option value="new">최신순</option>
                <option value="price-asc">낮은 가격순</option>
                <option value="price-desc">높은 가격순</option>
              </select>
            </div>
          </div>

          {error && <p className="error">{error}</p>}
          {loading ? (
            <div className="grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="card skeleton" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <p className="empty">조건에 맞는 상품이 없어요.</p>
          ) : (
            <div className="grid">
              {visible.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  rating={ratings[p.id]}
                  wished={wish.has(p.id)}
                  onOpen={() => setSelected(p)}
                  onAdd={() => addToCart(p)}
                  onWish={() => toggleWish(p)}
                />
              ))}
            </div>
          )}
        </main>
      )}

      <footer className="footer">© 2026 포케마트 굿즈샵 · 데모 프로젝트 (Supabase + Vercel)</footer>

      {selected && (
        <ProductModal
          product={selected}
          category={categories.find((c) => c.id === selected.category_id)}
          user={user}
          wished={wish.has(selected.id)}
          onClose={() => setSelected(null)}
          onAdd={(q) => addToCart(selected, q)}
          onWish={() => toggleWish(selected)}
          onReviewed={() => loadCatalog()}
          onLoginNeeded={() => setAuthOpen(true)}
        />
      )}
      {cartOpen && user && (
        <CartDrawer
          items={cart}
          onClose={() => setCartOpen(false)}
          onQty={setCartQty}
          onOrdered={(id) => {
            setCartOpen(false)
            loadUserData()
            loadCatalog()
            notify(`주문 #${id} 완료! 주문내역에서 확인하세요`)
            setView('orders')
          }}
        />
      )}
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} onDone={(m) => notify(m)} />}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
