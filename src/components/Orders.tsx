import { useEffect, useState } from 'react'
import { supabase, won } from '../supabase'
import type { Order } from '../types'

const STATUS: Record<Order['status'], string> = {
  pending: '결제 대기',
  paid: '결제 완료',
  shipped: '배송 중',
  delivered: '배송 완료',
  cancelled: '취소됨',
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null)

  useEffect(() => {
    supabase
      .from('orders')
      .select('id, status, total_amount, recipient_name, shipping_address, created_at, order_items(id, product_name, unit_price, quantity)')
      .order('created_at', { ascending: false })
      .then(({ data }) => setOrders((data as Order[]) ?? []))
  }, [])

  return (
    <main className="container orders">
      <h1>주문내역</h1>
      {orders === null ? (
        <p className="empty">불러오는 중…</p>
      ) : orders.length === 0 ? (
        <p className="empty">아직 주문이 없어요.</p>
      ) : (
        orders.map((o) => (
          <article key={o.id} className="order">
            <header>
              <div>
                <strong>주문 #{o.id}</strong>
                <small>{new Date(o.created_at).toLocaleString('ko-KR')}</small>
              </div>
              <span className={`status ${o.status}`}>{STATUS[o.status]}</span>
            </header>
            <ul>
              {o.order_items.map((i) => (
                <li key={i.id}>
                  <span>{i.product_name} × {i.quantity}</span>
                  <span>{won(i.unit_price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <footer>
              <small>{o.recipient_name} · {o.shipping_address}</small>
              <strong>{won(o.total_amount)}</strong>
            </footer>
          </article>
        ))
      )}
    </main>
  )
}
