-- =====================================================================
--  ÇiçekVitrin — Supabase kurulumu (tablolar + RLS + güvenli fonksiyonlar + Storage)
--
--  NASIL ÇALIŞTIRILIR:
--    Supabase Dashboard > SQL Editor > New query > bu dosyanın TAMAMINI yapıştır > RUN
--    Tekrar çalıştırmak güvenlidir (idempotent).
--
--  GÜVENLİK MODELİ (önemli):
--    Uygulama sadece herkese açık "anon / publishable" anahtarı kullanır.
--    Bu anahtar herkes tarafından görülebileceği için tablolara doğrudan
--    yazma izni VERİLMEZ. Bunun yerine:
--      • Tablolarda RLS açık; anon sadece YAYINDAKİ mağaza + ürünleri OKUYABİLİR.
--      • pin_code sütunu anon'a tamamen kapalıdır (bcrypt hash olarak saklanır).
--      • Tüm yazma işlemleri, PIN / oturum jetonunu kendisi doğrulayan
--        SECURITY DEFINER fonksiyonlarıyla (RPC) yapılır.
--      • Yanlış PIN denemesi 5'ten sonra 10 dk kilitlenir.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 1) TABLOLAR
-- ---------------------------------------------------------------------

create table if not exists public.shops (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique
                  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  shop_name     text not null check (char_length(shop_name) between 2 and 80),
  phone         text not null unique check (phone ~ '^90[0-9]{10}$'),   -- 905551234567
  pin_code      text not null,                                          -- bcrypt hash (düz PIN değil)
  logo_url      text,
  address       text not null default '',
  working_hours text not null default 'Her Gün 09:00 - 20:00',
  theme         text not null default 'botanical_luxury'
                  check (theme in ('botanical_luxury', 'modern_pastel')),
  is_published  boolean not null default true,
  status        text not null default 'trial'
                  check (status in ('trial', 'active', 'expired')),
  trial_ends_at timestamptz not null default (now() + interval '7 days'),
  created_at    timestamptz not null default now(),
  failed_pin_attempts integer not null default 0,
  locked_until  timestamptz
);

-- Eski kurulumdan geliyorsanız eksik sütunları ekler
alter table public.shops add column if not exists failed_pin_attempts integer not null default 0;
alter table public.shops add column if not exists locked_until timestamptz;

create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  shop_id     uuid not null references public.shops (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  category    text not null default 'Diğer',
  price       numeric(12, 2) not null check (price >= 0),
  description text,
  image_url   text not null default '',
  in_stock    boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists products_shop_idx on public.products (shop_id, sort_order, created_at desc);
create index if not exists shops_status_idx  on public.shops (status, trial_ends_at);

-- Oturum jetonları (tarayıcıda çerezde düz jeton, burada sadece SHA-256 özeti)
create table if not exists public.shop_sessions (
  token_hash text primary key,
  shop_id    uuid not null references public.shops (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists shop_sessions_shop_idx on public.shop_sessions (shop_id);

-- Super admin
create table if not exists public.admin_config (
  id              integer primary key default 1 check (id = 1),
  password_hash   text not null,
  failed_attempts integer not null default 0,
  locked_until    timestamptz
);
create table if not exists public.admin_sessions (
  token_hash text primary key,
  expires_at timestamptz not null
);

-- ---------------------------------------------------------------------
-- 2) ROW LEVEL SECURITY
-- ---------------------------------------------------------------------

alter table public.shops          enable row level security;
alter table public.products       enable row level security;
alter table public.shop_sessions  enable row level security;
alter table public.admin_config   enable row level security;
alter table public.admin_sessions enable row level security;

drop policy if exists "shops_public_read"    on public.shops;
drop policy if exists "products_public_read" on public.products;

-- Herkes: sadece yayında + süresi dolmamış mağazaları görebilir
create policy "shops_public_read" on public.shops
  for select to anon, authenticated
  using (
    is_published = true
    and (status = 'active' or (status = 'trial' and trial_ends_at > now()))
  );

-- Herkes: sadece o mağazaların ürünlerini görebilir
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

-- Yazma / diğer tablolar için HİÇBİR politika yok => anon doğrudan yazamaz.
revoke all on public.shops          from anon, authenticated;
revoke all on public.products       from anon, authenticated;
revoke all on public.shop_sessions  from anon, authenticated;
revoke all on public.admin_config   from anon, authenticated;
revoke all on public.admin_sessions from anon, authenticated;

-- pin_code, failed_pin_attempts, locked_until sütunları HARİÇ okuma izni
grant select (id, slug, shop_name, phone, logo_url, address, working_hours,
              theme, is_published, status, trial_ends_at, created_at)
  on public.shops to anon, authenticated;
grant select on public.products to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3) İÇ YARDIMCI FONKSİYONLAR (dışarıdan çağrılamaz)
-- ---------------------------------------------------------------------

create or replace function public._shop_json(s public.shops)
returns jsonb language sql immutable
set search_path = public, extensions as $$
  select to_jsonb(s) - 'pin_code' - 'failed_pin_attempts' - 'locked_until';
$$;

create or replace function public._new_session(p_shop uuid)
returns text language plpgsql security definer
set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(32), 'hex');
begin
  delete from public.shop_sessions where expires_at < now();
  insert into public.shop_sessions (token_hash, shop_id, expires_at)
  values (encode(digest(t, 'sha256'), 'hex'), p_shop, now() + interval '30 days');
  return t;
end $$;

create or replace function public._auth_shop(p_token text)
returns uuid language sql stable security definer
set search_path = public, extensions as $$
  select shop_id from public.shop_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and expires_at > now();
$$;

create or replace function public._is_admin(p_token text)
returns boolean language sql stable security definer
set search_path = public, extensions as $$
  select exists (
    select 1 from public.admin_sessions
    where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
      and expires_at > now()
  );
$$;

-- ---------------------------------------------------------------------
-- 4) ESNAF FONKSİYONLARI (RPC)  — hepsi { ok: true|false, ... } döner
-- ---------------------------------------------------------------------

-- Kayıt: mağaza oluşturur, slug'ı benzersiz yapar, oturum jetonu döner
create or replace function public.register_shop(
  p_name text, p_phone text, p_pin text, p_slug_base text
) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare
  v_name  text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_base  text;
  v_slug  text;
  v_i     int := 1;
  v_shop  public.shops;
  v_reserved text[] := array['panel','super-admin','admin','demo','api','giris','kayit',
                             'login','register','www','app','help','destek','_next'];
begin
  if char_length(v_name) not between 2 and 60 then
    return jsonb_build_object('ok', false, 'error', 'invalid_name');
  end if;
  if p_phone is null or p_phone !~ '^90[1-9][0-9]{9}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_phone');
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_pin');
  end if;
  if exists (select 1 from public.shops where phone = p_phone) then
    return jsonb_build_object('ok', false, 'error', 'phone_taken');
  end if;

  v_base := regexp_replace(lower(coalesce(p_slug_base, '')), '[^a-z0-9]+', '-', 'g');
  v_base := btrim(left(btrim(v_base, '-'), 50), '-');
  if v_base = '' then v_base := 'cicekci'; end if;
  if v_base = any (v_reserved) then v_base := v_base || '-cicek'; end if;

  v_slug := v_base;
  while exists (select 1 from public.shops where slug = v_slug) loop
    v_i := v_i + 1;
    v_slug := v_base || '-' || v_i;
  end loop;

  insert into public.shops (slug, shop_name, phone, pin_code)
  values (v_slug, v_name, p_phone, crypt(p_pin, gen_salt('bf', 8)))
  returning * into v_shop;

  return jsonb_build_object('ok', true, 'token', public._new_session(v_shop.id),
                            'shop', public._shop_json(v_shop));
exception when unique_violation then
  return jsonb_build_object('ok', false, 'error', 'conflict');
end $$;

-- Giriş: telefon + PIN. 5 hatalı denemeden sonra 10 dk kilit.
create or replace function public.login_shop(p_phone text, p_pin text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare s public.shops;
begin
  select * into s from public.shops where phone = p_phone;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked');
  end if;

  if s.pin_code = crypt(coalesce(p_pin, ''), s.pin_code) then
    update public.shops set failed_pin_attempts = 0, locked_until = null where id = s.id;
    return jsonb_build_object('ok', true, 'token', public._new_session(s.id),
                              'shop', public._shop_json(s));
  end if;

  update public.shops
     set failed_pin_attempts = case when failed_pin_attempts + 1 >= 5 then 0 else failed_pin_attempts + 1 end,
         locked_until        = case when failed_pin_attempts + 1 >= 5 then now() + interval '10 minutes' else null end
   where id = s.id;
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

create or replace function public.logout_session(p_token text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  delete from public.shop_sessions
   where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  return jsonb_build_object('ok', true);
end $$;

-- Oturumdaki mağazanın id'si (logo yüklemede kullanılır)
create or replace function public.whoami(p_token text)
returns uuid language sql stable security definer
set search_path = public, extensions as $$
  select public._auth_shop(p_token);
$$;

-- Panel: mağaza + tüm ürünler (yayında olmasa da kendi mağazasını görür)
create or replace function public.panel_load(p_token text)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token); s public.shops;
begin
  if v_id is null then return null; end if;
  select * into s from public.shops where id = v_id;
  if not found then return null; end if;
  return jsonb_build_object(
    'shop', public._shop_json(s),
    'products', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.sort_order asc, p.created_at desc)
      from public.products p where p.shop_id = v_id), '[]'::jsonb)
  );
end $$;

-- Müşteri vitrini: slug ile mağaza + ürünler (kapalıysa sadece adı döner)
create or replace function public.storefront(p_slug text)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions as $$
declare s public.shops; v_live boolean;
begin
  select * into s from public.shops where slug = lower(coalesce(p_slug, ''));
  if not found then return null; end if;
  v_live := s.is_published and (s.status = 'active' or (s.status = 'trial' and s.trial_ends_at > now()));
  if not v_live then
    return jsonb_build_object('live', false, 'shop', jsonb_build_object('shop_name', s.shop_name));
  end if;
  return jsonb_build_object(
    'live', true,
    'shop', public._shop_json(s),
    'products', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.sort_order asc, p.created_at desc)
      from public.products p where p.shop_id = s.id), '[]'::jsonb)
  );
end $$;

create or replace function public.panel_update_theme(p_token text, p_theme text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token);
begin
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  update public.shops set theme = p_theme where id = v_id;
  return jsonb_build_object('ok', true);
exception when check_violation then
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

create or replace function public.panel_update_settings(
  p_token text, p_name text, p_phone text, p_address text,
  p_hours text, p_published boolean, p_logo text
) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token); s public.shops;
begin
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  update public.shops set
      shop_name     = btrim(p_name),
      phone         = p_phone,
      address       = left(coalesce(p_address, ''), 300),
      working_hours = left(coalesce(p_hours, ''), 80),
      is_published  = coalesce(p_published, is_published),
      logo_url      = nullif(btrim(coalesce(p_logo, '')), '')
    where id = v_id
    returning * into s;
  return jsonb_build_object('ok', true, 'shop', public._shop_json(s));
exception
  when unique_violation then return jsonb_build_object('ok', false, 'error', 'phone_taken');
  when check_violation  then return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

create or replace function public.panel_change_pin(p_token text, p_current text, p_new text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token); s public.shops;
begin
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if p_new is null or p_new !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_pin');
  end if;
  select * into s from public.shops where id = v_id;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked');
  end if;
  if s.pin_code <> crypt(coalesce(p_current, ''), s.pin_code) then
    update public.shops
       set failed_pin_attempts = case when failed_pin_attempts + 1 >= 5 then 0 else failed_pin_attempts + 1 end,
           locked_until        = case when failed_pin_attempts + 1 >= 5 then now() + interval '10 minutes' else null end
     where id = v_id;
    return jsonb_build_object('ok', false, 'error', 'wrong_pin');
  end if;
  update public.shops
     set pin_code = crypt(p_new, gen_salt('bf', 8)), failed_pin_attempts = 0, locked_until = null
   where id = v_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.product_add(
  p_token text, p_name text, p_category text, p_price numeric,
  p_description text, p_image_url text
) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token); v_min int; pr public.products;
begin
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  select coalesce(min(sort_order), 0) - 1 into v_min from public.products where shop_id = v_id;
  insert into public.products (shop_id, name, category, price, description, image_url, sort_order)
  values (v_id, btrim(p_name), coalesce(nullif(btrim(p_category), ''), 'Diğer'), p_price,
          nullif(btrim(coalesce(p_description, '')), ''), coalesce(btrim(p_image_url), ''), v_min)
  returning * into pr;
  return jsonb_build_object('ok', true, 'product', to_jsonb(pr));
exception when check_violation then
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

-- Boş parametre (null) = o alanı değiştirme
create or replace function public.product_update(
  p_token text, p_id uuid, p_price numeric default null,
  p_in_stock boolean default null, p_name text default null
) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token);
begin
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  update public.products set
      price    = coalesce(p_price, price),
      in_stock = coalesce(p_in_stock, in_stock),
      name     = coalesce(nullif(btrim(p_name), ''), name)
    where id = p_id and shop_id = v_id;
  return jsonb_build_object('ok', true);
exception when check_violation then
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

create or replace function public.product_delete(p_token text, p_id uuid)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token);
begin
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  delete from public.products where id = p_id and shop_id = v_id;
  return jsonb_build_object('ok', true);
end $$;

-- "Örnek ürünlerle başla": sadece ürünü olmayan mağazaya ekler
create or replace function public.products_add_starter(p_token text, p_rows jsonb)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_id uuid := public._auth_shop(p_token); v_list jsonb;
begin
  if v_id is null then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if exists (select 1 from public.products where shop_id = v_id) then
    return jsonb_build_object('ok', false, 'error', 'not_empty');
  end if;

  insert into public.products (shop_id, name, category, price, description, image_url, sort_order)
  select v_id, r.name, coalesce(nullif(r.category, ''), 'Diğer'), r.price, r.description,
         coalesce(r.image_url, ''), (row_number() over ())::int - 1
  from jsonb_to_recordset(p_rows) as r(name text, category text, price numeric, description text, image_url text);

  select coalesce(jsonb_agg(to_jsonb(p) order by p.sort_order asc, p.created_at desc), '[]'::jsonb)
    into v_list from public.products p where p.shop_id = v_id;
  return jsonb_build_object('ok', true, 'products', v_list);
end $$;

-- ---------------------------------------------------------------------
-- 5) SUPER ADMIN FONKSİYONLARI
-- ---------------------------------------------------------------------

-- Şifreyi SADECE siz SQL Editor'dan ayarlarsınız (anon bu fonksiyonu çağıramaz):
--    select public.admin_set_password('GÜÇLÜ-BİR-ŞİFRE');
create or replace function public.admin_set_password(p_password text)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
  if p_password is null or char_length(p_password) < 8 then
    raise exception 'Şifre en az 8 karakter olmalı';
  end if;
  insert into public.admin_config (id, password_hash)
  values (1, crypt(p_password, gen_salt('bf', 10)))
  on conflict (id) do update
    set password_hash = excluded.password_hash, failed_attempts = 0, locked_until = null;
  delete from public.admin_sessions;
end $$;

create or replace function public.admin_login(p_password text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare c public.admin_config; t text;
begin
  select * into c from public.admin_config where id = 1;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_configured'); end if;
  if c.locked_until is not null and c.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked');
  end if;

  if c.password_hash = crypt(coalesce(p_password, ''), c.password_hash) then
    update public.admin_config set failed_attempts = 0, locked_until = null where id = 1;
    delete from public.admin_sessions where expires_at < now();
    t := encode(gen_random_bytes(32), 'hex');
    insert into public.admin_sessions (token_hash, expires_at)
    values (encode(digest(t, 'sha256'), 'hex'), now() + interval '8 hours');
    return jsonb_build_object('ok', true, 'token', t);
  end if;

  update public.admin_config
     set failed_attempts = case when failed_attempts + 1 >= 5 then 0 else failed_attempts + 1 end,
         locked_until    = case when failed_attempts + 1 >= 5 then now() + interval '10 minutes' else null end
   where id = 1;
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

create or replace function public.admin_logout(p_token text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  delete from public.admin_sessions
   where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_list(p_token text)
returns jsonb language plpgsql stable security definer
set search_path = public, extensions as $$
begin
  if not public._is_admin(p_token) then return null; end if;
  return jsonb_build_object(
    'shops', coalesce((select jsonb_agg(public._shop_json(s) order by s.created_at desc)
                       from public.shops s), '[]'::jsonb),
    'counts', coalesce((select jsonb_object_agg(x.shop_id::text, x.n)
                        from (select shop_id, count(*) as n from public.products group by shop_id) x),
                       '{}'::jsonb)
  );
end $$;

create or replace function public.admin_set_status(p_token text, p_shop uuid, p_status text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  if not public._is_admin(p_token) then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  update public.shops set status = p_status where id = p_shop;
  return jsonb_build_object('ok', true);
exception when check_violation then
  return jsonb_build_object('ok', false, 'error', 'invalid');
end $$;

create or replace function public.admin_extend_trial(p_token text, p_shop uuid, p_days integer)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  if not public._is_admin(p_token) then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  update public.shops
     set trial_ends_at = greatest(now(), trial_ends_at) + (least(365, greatest(1, coalesce(p_days, 7))) * interval '1 day'),
         status = 'trial'
   where id = p_shop;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_set_published(p_token text, p_shop uuid, p_published boolean)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  if not public._is_admin(p_token) then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  update public.shops set is_published = coalesce(p_published, true) where id = p_shop;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_delete_shop(p_token text, p_shop uuid)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  if not public._is_admin(p_token) then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  delete from public.shops where id = p_shop;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_reset_pin(p_token text, p_shop uuid, p_pin text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  if not public._is_admin(p_token) then return jsonb_build_object('ok', false, 'error', 'unauthorized'); end if;
  if p_pin is null or p_pin !~ '^[0-9]{4}$' then return jsonb_build_object('ok', false, 'error', 'invalid_pin'); end if;
  update public.shops
     set pin_code = crypt(p_pin, gen_salt('bf', 8)), failed_pin_attempts = 0, locked_until = null
   where id = p_shop;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 6) FONKSİYON ERİŞİM İZİNLERİ
-- ---------------------------------------------------------------------

-- İç fonksiyonlar ve şifre ayarlama: kimse dışarıdan çağıramaz
revoke all on function public._shop_json(public.shops)       from public, anon, authenticated;
revoke all on function public._new_session(uuid)             from public, anon, authenticated;
revoke all on function public._auth_shop(text)               from public, anon, authenticated;
revoke all on function public._is_admin(text)                from public, anon, authenticated;
revoke all on function public.admin_set_password(text)       from public, anon, authenticated;

-- Uygulamanın çağırdığı açık API (her biri kendi içinde PIN/jeton doğrular)
revoke all on function public.register_shop(text, text, text, text)                           from public;
revoke all on function public.login_shop(text, text)                                          from public;
revoke all on function public.logout_session(text)                                            from public;
revoke all on function public.whoami(text)                                                    from public;
revoke all on function public.panel_load(text)                                                from public;
revoke all on function public.storefront(text)                                                from public;
revoke all on function public.panel_update_theme(text, text)                                  from public;
revoke all on function public.panel_update_settings(text, text, text, text, text, boolean, text) from public;
revoke all on function public.panel_change_pin(text, text, text)                              from public;
revoke all on function public.product_add(text, text, text, numeric, text, text)              from public;
revoke all on function public.product_update(text, uuid, numeric, boolean, text)              from public;
revoke all on function public.product_delete(text, uuid)                                      from public;
revoke all on function public.products_add_starter(text, jsonb)                               from public;
revoke all on function public.admin_login(text)                                               from public;
revoke all on function public.admin_logout(text)                                              from public;
revoke all on function public.admin_list(text)                                                from public;
revoke all on function public.admin_set_status(text, uuid, text)                              from public;
revoke all on function public.admin_extend_trial(text, uuid, integer)                         from public;
revoke all on function public.admin_set_published(text, uuid, boolean)                        from public;
revoke all on function public.admin_delete_shop(text, uuid)                                   from public;
revoke all on function public.admin_reset_pin(text, uuid, text)                               from public;

grant execute on function public.register_shop(text, text, text, text)                           to anon, authenticated;
grant execute on function public.login_shop(text, text)                                          to anon, authenticated;
grant execute on function public.logout_session(text)                                            to anon, authenticated;
grant execute on function public.whoami(text)                                                    to anon, authenticated;
grant execute on function public.panel_load(text)                                                to anon, authenticated;
grant execute on function public.storefront(text)                                                to anon, authenticated;
grant execute on function public.panel_update_theme(text, text)                                  to anon, authenticated;
grant execute on function public.panel_update_settings(text, text, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.panel_change_pin(text, text, text)                              to anon, authenticated;
grant execute on function public.product_add(text, text, text, numeric, text, text)              to anon, authenticated;
grant execute on function public.product_update(text, uuid, numeric, boolean, text)              to anon, authenticated;
grant execute on function public.product_delete(text, uuid)                                      to anon, authenticated;
grant execute on function public.products_add_starter(text, jsonb)                               to anon, authenticated;
grant execute on function public.admin_login(text)                                               to anon, authenticated;
grant execute on function public.admin_logout(text)                                              to anon, authenticated;
grant execute on function public.admin_list(text)                                                to anon, authenticated;
grant execute on function public.admin_set_status(text, uuid, text)                              to anon, authenticated;
grant execute on function public.admin_extend_trial(text, uuid, integer)                         to anon, authenticated;
grant execute on function public.admin_set_published(text, uuid, boolean)                        to anon, authenticated;
grant execute on function public.admin_delete_shop(text, uuid)                                   to anon, authenticated;
grant execute on function public.admin_reset_pin(text, uuid, text)                               to anon, authenticated;

-- ---------------------------------------------------------------------
-- 7) STORAGE — "logos" (public) bucket
--    • Herkes logoları OKUYABİLİR (public bucket).
--    • Yükleme: sadece YAYINDAKİ bir mağazanın kendi klasörüne (<shop_id>/dosya.png),
--      sadece görsel (max 2 MB). Üzerine yazma / silme / güncelleme İZNİ YOK.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'])
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];

drop policy if exists "logos_public_read"   on storage.objects;
drop policy if exists "logos_shop_upload"   on storage.objects;

create policy "logos_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'logos');

create policy "logos_shop_upload" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] in (select id::text from public.shops)
  );

-- ---------------------------------------------------------------------
-- 8) SÜPER ADMİN ŞİFRESİNİ AYARLAYIN (aşağıdaki satırdaki şifreyi DEĞİŞTİRİP çalıştırın)
-- ---------------------------------------------------------------------
-- select public.admin_set_password('BURAYA-GÜÇLÜ-BİR-ŞİFRE-YAZIN');
