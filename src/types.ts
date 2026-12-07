export type Category = { id: number; slug: string; name: string; description: string | null }

export type Product = {
  id: number
  category_id: number | null
  slug: string
  name: string
  description: string | null
  pokemon_name: string | null
  pokedex_no: number | null
  price: number
  stock: number
  image_url: string | null
}

export type Rating = { product_id: number; avg_rating: number; review_count: number }

export type CartItem = { product_id: number; quantity: number; product: Product }

export type Review = { id: number; product_id: number; user_id: string; rating: number; content: string | null; created_at: string }

export type Order = {
  id: number
  status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled'
  total_amount: number
  recipient_name: string
  shipping_address: string
  created_at: string
  order_items: { id: number; product_name: string; unit_price: number; quantity: number }[]
}
