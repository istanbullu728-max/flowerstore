-- =====================================================================
--  ÇiçekVitrin — Supabase şeması (Multi-tenant Micro-SaaS)
--  Supabase Dashboard > SQL Editor > New query > yapıştır > RUN
--  Tekrar çalıştırılabilir (idempotent) şekilde yazılmıştır.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) TABLOLAR
-- ---------------------------------------------------------------------

create table if not exists public.shops (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique
                  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  shop_name     text not null check (char_length(shop_name) between 2 and 80),
  phone         text not null unique
                  check (phone ~ '^90[0-9]{10}$'),          -- örn: 905551234567
  -- 4 haneli PIN, uygulama tarafında bcrypt ile HASH'lenerek saklanır
  -- (düz metin 4 haneli PIN veritabanı sızıntısında anında kırılır).
  pin_code      text not null,
  logo_url      text,
  address       text not null default '',
  working_hours text not null default 'Her Gün 09:00 - 20:00',
  theme         text not null default 'botanical_luxury'
                  check (theme in ('botanical_luxury', 'modern_pastel')),
  is_published  boolean not null default true,
  status        text not null default 'trial'
                  check (status in ('trial', 'active', 'expired')),
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  created_at    timestamptz not null default now()
);

create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  shop_id     uuid not null references public.shops (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  category    text not null default 'Diğer',   -- Güller, Orkideler, Buketler, Saksı Çiçekleri, Çelenk & Açılış ...
  price       numeric(12, 2) not null check (price >= 0),
  description text,
  image_url   text not null default '',        -- internetten yapıştırılan görsel bağlantısı
  in_stock    boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists products_shop_idx   on public.products (shop_id, sort_order, created_at desc);
create index if not exists shops_status_idx    on public.shops (status, trial_ends_at);

-- ---------------------------------------------------------------------
-- 2) ROW LEVEL SECURITY
--
--  Güvenlik modeli:
--   • Müşteriler (anon/authenticated) SADECE yayında olan ve süresi
--     dolmamış mağazaları + onların ürünlerini OKUYABİLİR.
--   • pin_code sütunu anon/authenticated rollerine hiç açılmaz
--     (column-level GRANT). `select *` anon için bilerek hata verir.
--   • Yazma (insert/update/delete) politikası YOKTUR: tüm yazma işlemleri
--     Next.js sunucusundan service_role anahtarıyla yapılır (RLS'i aşar)
--     ve her işlem, imzalı oturum çerezindeki shop_id ile sınırlandırılır.
--   • service_role anahtarı yalnızca sunucuda tutulur, tarayıcıya gitmez.
-- ---------------------------------------------------------------------

alter table public.shops    enable row level security;
alter table public.products enable row level security;

drop policy if exists "shops_public_read"    on public.shops;
drop policy if exists "products_public_read" on public.products;

create policy "shops_public_read" on public.shops
  for select to anon, authenticated
  using (
    is_published = true
    and (status = 'active' or (status = 'trial' and trial_ends_at > now()))
  );

create policy "products_public_read" on public.products
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.shops s
      where s.id = products.shop_id
        and s.is_published = true
        and (s.status = 'active' or (s.status = 'trial' and s.trial_ends_at > now()))
    )
  );

-- Tablo seviyesindeki tüm yetkileri kaldır, sonra sadece güvenli sütunları aç
revoke all on public.shops    from anon, authenticated;
revoke all on public.products from anon, authenticated;

grant select (id, slug, shop_name, phone, logo_url, address, working_hours,
              theme, is_published, status, trial_ends_at, created_at)
  on public.shops to anon, authenticated;

grant select on public.products to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3) STORAGE — logo yüklemeleri
--    Bucket herkese açık OKUNUR; yükleme sadece sunucudan (service_role).
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'])
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];

drop policy if exists "logos_public_read" on storage.objects;
create policy "logos_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'logos');
