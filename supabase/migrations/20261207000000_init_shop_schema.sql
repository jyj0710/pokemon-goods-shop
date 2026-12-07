-- Pokemon goods shop: initial schema
-- ===== Types =====
create type public.order_status as enum ('pending','paid','shipped','delivered','cancelled');
create type public.user_role as enum ('customer','admin');

-- ===== Tables =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  address text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  description text,
  sort_order int not null default 0
);

create table public.products (
  id bigint generated always as identity primary key,
  category_id bigint references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  description text,
  pokemon_name text,
  pokedex_no int check (pokedex_no > 0),
  price int not null check (price >= 0),
  stock int not null default 0 check (stock >= 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create index products_pokemon_idx on public.products(pokemon_name);

create table public.cart_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete cascade,
  quantity int not null check (quantity > 0),
  added_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index cart_items_product_idx on public.cart_items(product_id);

create table public.wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index wishlists_product_idx on public.wishlists(product_id);

create table public.orders (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  status public.order_status not null default 'pending',
  total_amount int not null check (total_amount >= 0),
  recipient_name text not null,
  recipient_phone text not null,
  shipping_address text not null,
  created_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  product_id bigint references public.products(id) on delete set null,
  product_name text not null,
  unit_price int not null check (unit_price >= 0),
  quantity int not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);

create table public.reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  content text,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_user_idx on public.reviews(user_id);

-- ===== Helpers =====
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- prevent customers from promoting themselves to admin
create or replace function public.protect_profile_role()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'role change not allowed';
  end if;
  return new;
end; $$;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ===== Atomic checkout =====
create or replace function public.place_order(
  p_recipient_name text, p_recipient_phone text, p_shipping_address text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_order_id bigint;
  v_total int;
  r record;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from public.cart_items where user_id = v_uid) then
    raise exception 'cart is empty';
  end if;

  -- lock products & validate stock
  for r in
    select c.product_id, c.quantity, p.name, p.price, p.stock, p.is_active
    from public.cart_items c join public.products p on p.id = c.product_id
    where c.user_id = v_uid
    order by c.product_id
    for update of p
  loop
    if not r.is_active then raise exception '판매 중지된 상품: %', r.name; end if;
    if r.stock < r.quantity then raise exception '재고 부족: % (남은 수량 %)', r.name, r.stock; end if;
  end loop;

  select sum(c.quantity * p.price) into v_total
  from public.cart_items c join public.products p on p.id = c.product_id
  where c.user_id = v_uid;

  insert into public.orders (user_id, total_amount, recipient_name, recipient_phone, shipping_address)
  values (v_uid, v_total, p_recipient_name, p_recipient_phone, p_shipping_address)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
  select v_order_id, p.id, p.name, p.price, c.quantity
  from public.cart_items c join public.products p on p.id = c.product_id
  where c.user_id = v_uid;

  update public.products p set stock = p.stock - c.quantity
  from public.cart_items c where c.user_id = v_uid and c.product_id = p.id;

  -- the client clears its own cart (RLS-scoped) after this returns
  return v_order_id;
end; $$;

revoke execute on function public.place_order(text,text,text) from public, anon;
grant execute on function public.place_order(text,text,text) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- product rating summary view (respects RLS of caller)
create view public.product_ratings with (security_invoker = true) as
  select product_id, round(avg(rating)::numeric, 1) as avg_rating, count(*) as review_count
  from public.reviews group by product_id;

-- ===== RLS =====
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;

-- profiles
create policy "own profile read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- categories / products: public catalog, admin write
create policy "catalog read categories" on public.categories for select to anon, authenticated using (true);
create policy "admin write categories" on public.categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "catalog read products" on public.products for select to anon, authenticated
  using (is_active or (select public.is_admin()));
create policy "admin insert products" on public.products for insert to authenticated
  with check ((select public.is_admin()));
create policy "admin update products" on public.products for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin delete products" on public.products for delete to authenticated
  using ((select public.is_admin()));

-- cart / wishlist: owner only
create policy "own cart" on public.cart_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own wishlist" on public.wishlists for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- orders: read own (inserts only via place_order), admin can update status
create policy "read own orders" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admin update orders" on public.orders for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "read own order items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                 and (o.user_id = (select auth.uid()) or (select public.is_admin()))));

-- reviews: public read, author write
create policy "read reviews" on public.reviews for select to anon, authenticated using (true);
create policy "write own review" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "update own review" on public.reviews for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own review" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()));
