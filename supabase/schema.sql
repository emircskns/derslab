-- =====================================================================
-- DersLab veritabanı şeması
-- Supabase → SQL Editor → New query → bu dosyanın tamamını yapıştır → Run
-- Dosya tekrar çalıştırılabilir (idempotent): var olanı bozmadan günceller.
-- =====================================================================

-- ---------- Paketler (fiyatlar sunucuda da tutulur, sipariş tutarı burada hesaplanır) ----------
create table if not exists public.plans (
  id text primary key,
  name text not null,
  price integer not null check (price >= 0),
  months integer not null check (months > 0)
);
insert into public.plans (id, name, price, months) values
  ('monthly', 'Aylık', 299, 1),
  ('semester', 'Dönemlik', 999, 4),
  ('yearly', 'Yıllık', 1799, 12)
on conflict (id) do update set name = excluded.name, price = excluded.price, months = excluded.months;

-- ---------- Profiller ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  handle text not null unique,
  dept_id text,
  sinif text,
  color text not null default '#DCE6FF',
  invite_code text not null unique,
  ref_code text,
  plan_id text,
  plan_name text,
  plan_until timestamptz,
  banned boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_banned() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select banned from public.profiles where id = auth.uid()), false)
$$;

-- Kullanıcı kendi profilinde sadece ad, bölüm, sınıf ve renk değiştirebilir
create or replace function public.protect_profile() returns trigger
language plpgsql set search_path = public as $$
begin
  -- SQL Editor / sunucu (oturum yok), admin veya sistem tetikleyicisi: serbest
  if auth.uid() is null or coalesce(current_setting('derslab.bypass', true), '') = 'on' or public.is_admin() then
    return new;
  end if;
  new.id := old.id;
  new.handle := old.handle;
  new.invite_code := old.invite_code;
  new.ref_code := old.ref_code;
  new.plan_id := old.plan_id;
  new.plan_name := old.plan_name;
  new.plan_until := old.plan_until;
  new.banned := old.banned;
  new.is_admin := old.is_admin;
  new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles for each row execute function public.protect_profile();

-- Yeni kullanıcı kaydında profil oluştur + davet kodu ödülü
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text := left(trim(coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1))), 60);
  v_base text;
  v_handle text;
  v_code text;
  v_ref text := upper(nullif(trim(new.raw_user_meta_data ->> 'ref'), ''));
  v_referrer uuid;
  v_colors text[] := array['#DCE6FF', '#FFE7CC', '#D9F5EC', '#FDE2E7', '#EAE3FF', '#D6F3FA'];
begin
  if char_length(v_name) < 2 then v_name := 'Öğrenci'; end if;
  v_base := regexp_replace(translate(lower(v_name), 'çğıöşüâîû', 'cgiosuaiu'), '[^a-z0-9]', '', 'g');
  if v_base = '' then v_base := 'ogrenci'; end if;
  v_base := left(v_base, 14);
  loop
    v_handle := v_base || (10 + floor(random() * 90))::int;
    exit when not exists (select 1 from public.profiles where handle = v_handle);
  end loop;
  loop
    v_code := left(upper(regexp_replace(translate(split_part(v_name, ' ', 1), 'çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU'), '[^A-Za-z]', '', 'g')), 6);
    if v_code = '' then v_code := 'OGR'; end if;
    v_code := v_code || (100 + floor(random() * 900))::int;
    exit when not exists (select 1 from public.profiles where invite_code = v_code);
  end loop;

  insert into public.profiles (id, name, handle, dept_id, sinif, color, invite_code, ref_code)
  values (new.id, v_name, v_handle,
          nullif(new.raw_user_meta_data ->> 'dept_id', ''),
          nullif(new.raw_user_meta_data ->> 'sinif', ''),
          v_colors[1 + floor(random() * 6)::int],
          v_code, v_ref);

  -- Davet kodu: hem davet eden hem yeni üye 7 gün Premium kazanır
  if v_ref is not null then
    select id into v_referrer from public.profiles where invite_code = v_ref and id <> new.id;
    if v_referrer is not null then
      perform set_config('derslab.bypass', 'on', true);
      update public.profiles
         set plan_until = greatest(coalesce(plan_until, now()), now()) + interval '7 days',
             plan_id = coalesce(case when plan_until > now() then plan_id end, 'davet'),
             plan_name = coalesce(case when plan_until > now() then plan_name end, 'Davet hediyesi')
       where id in (v_referrer, new.id);
      perform set_config('derslab.bypass', 'off', true);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
drop policy if exists "profil: kendi veya admin okur" on public.profiles;
create policy "profil: kendi veya admin okur" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profil: kendi veya admin günceller" on public.profiles;
create policy "profil: kendi veya admin günceller" on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- Topluluk için herkese açık profil alanları (e-posta, paket vb. içermez)
create or replace view public.public_profiles as
  select id, name, handle, color, dept_id from public.profiles;
revoke all on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;

-- ---------- İlerleme ve günlük seri ----------
create table if not exists public.progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_id text not null,
  lesson_id text not null,
  task_id text not null,
  done_at timestamptz not null default now(),
  primary key (user_id, course_id, lesson_id, task_id)
);
alter table public.progress enable row level security;
drop policy if exists "ilerleme: okuma" on public.progress;
create policy "ilerleme: okuma" on public.progress for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "ilerleme: ekleme" on public.progress;
create policy "ilerleme: ekleme" on public.progress for insert with check (user_id = auth.uid() and not public.is_banned());
drop policy if exists "ilerleme: silme" on public.progress;
create policy "ilerleme: silme" on public.progress for delete using (user_id = auth.uid());

create table if not exists public.activity_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
alter table public.activity_days enable row level security;
drop policy if exists "seri: okuma" on public.activity_days;
create policy "seri: okuma" on public.activity_days for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "seri: ekleme" on public.activity_days;
create policy "seri: ekleme" on public.activity_days for insert with check (user_id = auth.uid() and day between current_date - 1 and current_date + 1);

-- ---------- Topluluk ----------
create table if not exists public.posts (
  id bigint generated always as identity primary key,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null default 'soru' check (kind in ('soru', 'not', 'sohbet', 'duyuru')),
  text text not null check (char_length(text) between 2 and 600),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.replies (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) between 2 and 600),
  created_at timestamptz not null default now()
);
create table if not exists public.likes (
  post_id bigint not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  primary key (post_id, user_id)
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists replies_post_idx on public.replies (post_id);

-- Spam koruması: uzunluk, bağlantı sayısı, tekrar ve hız sınırı (sunucu tarafı)
create or replace function public.check_community_text() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_recent int;
  v_max int := case when tg_table_name = 'posts' then 5 else 10 end;
begin
  if public.is_admin() then return new; end if;
  if public.is_banned() then raise exception 'Hesabın askıya alınmış.' using errcode = 'P0001'; end if;
  new.text := trim(new.text);
  if char_length(new.text) < 2 or char_length(new.text) > 280 then raise exception 'Mesaj 2 ile 280 karakter arasında olmalı.' using errcode = 'P0001'; end if;
  if (select count(*) from regexp_matches(new.text, '(https?://|www\.)', 'gi')) > 1 then raise exception 'Gönderide en fazla bir bağlantı olabilir.' using errcode = 'P0001'; end if;
  if tg_table_name = 'posts' then
    select count(*) into v_recent from public.posts where author_id = new.author_id and created_at > now() - interval '10 minutes';
    if exists (select 1 from public.posts where author_id = new.author_id and text = new.text and created_at > now() - interval '1 day') then
      raise exception 'Bu gönderiyi zaten paylaştın.' using errcode = 'P0001';
    end if;
  else
    select count(*) into v_recent from public.replies where author_id = new.author_id and created_at > now() - interval '10 minutes';
  end if;
  if v_recent >= v_max then raise exception 'Çok hızlı paylaşıyorsun. Birkaç dakika sonra tekrar dene.' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists posts_check on public.posts;
create trigger posts_check before insert on public.posts for each row execute function public.check_community_text();
drop trigger if exists replies_check on public.replies;
create trigger replies_check before insert on public.replies for each row execute function public.check_community_text();

alter table public.posts enable row level security;
alter table public.replies enable row level security;
alter table public.likes enable row level security;
drop policy if exists "gönderi: üyeler okur" on public.posts;
create policy "gönderi: üyeler okur" on public.posts for select to authenticated using (true);
drop policy if exists "gönderi: ekleme" on public.posts;
create policy "gönderi: ekleme" on public.posts for insert to authenticated with check (author_id = auth.uid() and ((kind <> 'duyuru' and not pinned) or public.is_admin()));
drop policy if exists "gönderi: admin günceller" on public.posts;
create policy "gönderi: admin günceller" on public.posts for update using (public.is_admin());
drop policy if exists "gönderi: silme" on public.posts;
create policy "gönderi: silme" on public.posts for delete using (author_id = auth.uid() or public.is_admin());
drop policy if exists "yanıt: üyeler okur" on public.replies;
create policy "yanıt: üyeler okur" on public.replies for select to authenticated using (true);
drop policy if exists "yanıt: ekleme" on public.replies;
create policy "yanıt: ekleme" on public.replies for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "yanıt: silme" on public.replies;
create policy "yanıt: silme" on public.replies for delete using (author_id = auth.uid() or public.is_admin());
drop policy if exists "beğeni: okuma" on public.likes;
create policy "beğeni: okuma" on public.likes for select to authenticated using (true);
drop policy if exists "beğeni: ekleme" on public.likes;
create policy "beğeni: ekleme" on public.likes for insert to authenticated with check (user_id = auth.uid() and not public.is_banned());
drop policy if exists "beğeni: silme" on public.likes;
create policy "beğeni: silme" on public.likes for delete using (user_id = auth.uid());

-- Akış: gönderiler + yazar + beğeni + yanıtlar tek çağrıda
create or replace function public.get_feed(p_limit int default 50) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x.pinned desc, x.created_at desc), '[]'::jsonb) from (
    select p.id, p.kind, p.text, p.pinned, p.created_at,
      jsonb_build_object('id', a.id, 'name', a.name, 'handle', a.handle, 'color', a.color, 'dept_id', a.dept_id, 'team', a.is_admin) as author,
      (select count(*) from public.likes l where l.post_id = p.id) as like_count,
      exists (select 1 from public.likes l where l.post_id = p.id and l.user_id = auth.uid()) as liked,
      coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'text', r.text, 'created_at', r.created_at,
        'author', jsonb_build_object('id', ra.id, 'name', ra.name, 'handle', ra.handle, 'color', ra.color)) order by r.created_at)
        from public.replies r join public.profiles ra on ra.id = r.author_id where r.post_id = p.id), '[]'::jsonb) as replies
    from public.posts p join public.profiles a on a.id = p.author_id
    order by p.pinned desc, p.created_at desc
    limit least(greatest(p_limit, 1), 200)
  ) x where auth.uid() is not null
$$;

-- ---------- Kuponlar ----------
create table if not exists public.coupons (
  code text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  type text not null check (type in ('percent', 'fixed')),
  value integer not null check (value > 0),
  plan_id text references public.plans (id),
  max_uses integer not null default 0 check (max_uses >= 0),
  uses integer not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  label text,
  created_at timestamptz not null default now(),
  check (type <> 'percent' or value between 1 and 90),
  check (type <> 'fixed' or plan_id is not null)
);
insert into public.coupons (code, type, value, plan_id, label) values
  ('LANSMAN', 'fixed', 799, 'semester', 'Lansman: dönemlik paket 799 TL'),
  ('TIKTOK10', 'percent', 10, null, 'TikTok kodu: %10 indirim'),
  ('FINAL20', 'percent', 20, null, 'Final haftası: %20 indirim')
on conflict (code) do nothing;
alter table public.coupons enable row level security;
drop policy if exists "kupon: admin" on public.coupons;
create policy "kupon: admin" on public.coupons for all using (public.is_admin()) with check (public.is_admin());

-- Kupon kontrolü: kodlar listelenemez, sadece tek tek sorgulanır
create or replace function public.check_coupon(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.coupons;
begin
  select * into c from public.coupons where code = upper(trim(p_code));
  if not found or not c.active then return jsonb_build_object('error', 'Bu kod geçerli değil.'); end if;
  if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('error', 'Bu kodun süresi dolmuş.'); end if;
  if c.max_uses > 0 and c.uses >= c.max_uses then return jsonb_build_object('error', 'Bu kodun kullanım hakkı dolmuş.'); end if;
  return jsonb_build_object('code', c.code, 'type', c.type, 'value', c.value, 'plan', c.plan_id, 'label', c.label);
end $$;

-- ---------- Siparişler (ödeme altyapısı bağlanana kadar admin onayıyla) ----------
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  plan_id text not null references public.plans (id),
  coupon_code text,
  price integer not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.orders enable row level security;
drop policy if exists "sipariş: okuma" on public.orders;
create policy "sipariş: okuma" on public.orders for select using (user_id = auth.uid() or public.is_admin());

create or replace function public.create_order(p_plan text, p_coupon text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  pl public.plans;
  c jsonb;
  v_price int;
  o public.orders;
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın.' using errcode = 'P0001'; end if;
  if public.is_banned() then raise exception 'Hesabın askıya alınmış.' using errcode = 'P0001'; end if;
  select * into pl from public.plans where id = p_plan;
  if not found then raise exception 'Geçersiz paket.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.orders where user_id = auth.uid() and status = 'pending') then
    raise exception 'Zaten bekleyen bir siparişin var.' using errcode = 'P0001';
  end if;
  v_price := pl.price;
  if nullif(trim(p_coupon), '') is not null then
    c := public.check_coupon(p_coupon);
    if c ? 'error' then raise exception '%', c ->> 'error' using errcode = 'P0001'; end if;
    if c ->> 'type' = 'percent' then v_price := round(pl.price * (100 - (c ->> 'value')::int) / 100.0);
    elsif c ->> 'plan' = pl.id then v_price := (c ->> 'value')::int;
    end if;
  end if;
  insert into public.orders (user_id, plan_id, coupon_code, price)
  values (auth.uid(), pl.id, case when c is null then null else c ->> 'code' end, v_price)
  returning * into o;
  return to_jsonb(o);
end $$;

create or replace function public.cancel_my_order(p_id bigint) returns void
language sql security definer set search_path = public as $$
  update public.orders set status = 'cancelled', decided_at = now() where id = p_id and user_id = auth.uid() and status = 'pending';
$$;

-- ---------- Site ayarları ve içerik düzenlemeleri ----------
create table if not exists public.site_config (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.site_config (key, value) values ('settings', '{}'::jsonb), ('content', '{"depts":{},"courses":{}}'::jsonb)
on conflict (key) do nothing;
alter table public.site_config enable row level security;
drop policy if exists "ayar: herkes okur" on public.site_config;
create policy "ayar: herkes okur" on public.site_config for select using (true);
drop policy if exists "ayar: admin yazar" on public.site_config;
create policy "ayar: admin yazar" on public.site_config for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Admin fonksiyonları ----------
create or replace function public.admin_list_users() returns table (
  id uuid, email text, name text, handle text, dept_id text, sinif text, color text, invite_code text, ref_code text,
  plan_id text, plan_name text, plan_until timestamptz, banned boolean, is_admin boolean, created_at timestamptz,
  last_sign_in_at timestamptz, email_confirmed boolean, task_count bigint, best_days bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz.' using errcode = '42501'; end if;
  return query
    select p.id, u.email::text, p.name, p.handle, p.dept_id, p.sinif, p.color, p.invite_code, p.ref_code,
           p.plan_id, p.plan_name, p.plan_until, p.banned, p.is_admin, p.created_at,
           u.last_sign_in_at, (u.email_confirmed_at is not null),
           (select count(*) from public.progress g where g.user_id = p.id),
           (select count(*) from public.activity_days d where d.user_id = p.id)
      from public.profiles p join auth.users u on u.id = p.id
     order by p.created_at desc;
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'premium', (select count(*) from public.profiles where plan_until > now()),
    'week', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'tasks', (select count(*) from public.progress),
    'posts', (select count(*) from public.posts),
    'pending_orders', (select count(*) from public.orders where status = 'pending'),
    'revenue', (select coalesce(sum(price), 0) from public.orders where status = 'approved'),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'n', (select count(*) from public.profiles where created_at::date = d::date)) order by d), '[]'::jsonb)
                from generate_series(current_date - 13, current_date, interval '1 day') d),
    'by_dept', (select coalesce(jsonb_object_agg(coalesce(dept_id, '-'), n), '{}'::jsonb) from (select dept_id, count(*) n from public.profiles group by dept_id) t)
  );
end $$;

create or replace function public.admin_grant_plan(p_user uuid, p_plan text, p_days int) returns void
language plpgsql security definer set search_path = public as $$
declare pl public.plans;
begin
  if not public.is_admin() then raise exception 'Yetkisiz.' using errcode = '42501'; end if;
  if p_days < 1 or p_days > 730 then raise exception 'Gün sayısı 1-730 arasında olmalı.' using errcode = 'P0001'; end if;
  select * into pl from public.plans where id = p_plan;
  update public.profiles set plan_id = coalesce(pl.id, 'hediye'), plan_name = coalesce(pl.name, 'Hediye'),
         plan_until = greatest(coalesce(plan_until, now()), now()) + make_interval(days => p_days)
   where id = p_user;
end $$;

create or replace function public.admin_revoke_plan(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz.' using errcode = '42501'; end if;
  update public.profiles set plan_id = null, plan_name = null, plan_until = null where id = p_user;
end $$;

create or replace function public.admin_decide_order(p_id bigint, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders; pl public.plans;
begin
  if not public.is_admin() then raise exception 'Yetkisiz.' using errcode = '42501'; end if;
  select * into o from public.orders where id = p_id for update;
  if not found or o.status <> 'pending' then raise exception 'Sipariş bulunamadı ya da zaten sonuçlanmış.' using errcode = 'P0001'; end if;
  update public.orders set status = case when p_approve then 'approved' else 'rejected' end, decided_at = now() where id = p_id;
  if p_approve then
    select * into pl from public.plans where id = o.plan_id;
    update public.profiles set plan_id = pl.id, plan_name = pl.name,
           plan_until = greatest(coalesce(plan_until, now()), now()) + make_interval(months => pl.months)
     where id = o.user_id;
    if o.coupon_code is not null then update public.coupons set uses = uses + 1 where code = o.coupon_code; end if;
  end if;
end $$;

create or replace function public.admin_list_orders() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz.' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'plan_id', o.plan_id, 'coupon_code', o.coupon_code, 'price', o.price, 'status', o.status,
            'created_at', o.created_at, 'decided_at', o.decided_at, 'user', jsonb_build_object('id', p.id, 'name', p.name, 'email', u.email)) order by o.created_at desc), '[]'::jsonb)
          from public.orders o join public.profiles p on p.id = o.user_id join auth.users u on u.id = o.user_id);
end $$;

create or replace function public.admin_delete_user(p_user uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Yetkisiz.' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'Kendi hesabını buradan silemezsin.' using errcode = 'P0001'; end if;
  delete from auth.users where id = p_user;
end $$;

-- KVKK: kullanıcının kendi hesabını ve tüm verilerini silmesi
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın.' using errcode = 'P0001'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- Yetkiler ----------
grant select on public.plans to anon, authenticated;
alter table public.plans enable row level security;
drop policy if exists "paket: herkes okur" on public.plans;
create policy "paket: herkes okur" on public.plans for select using (true);

revoke execute on function public.get_feed(int), public.create_order(text, text), public.cancel_my_order(bigint),
  public.admin_list_users(), public.admin_stats(), public.admin_grant_plan(uuid, text, int), public.admin_revoke_plan(uuid),
  public.admin_decide_order(bigint, boolean), public.admin_list_orders(), public.admin_delete_user(uuid), public.delete_my_account()
  from anon, public;
grant execute on function public.get_feed(int), public.create_order(text, text), public.cancel_my_order(bigint),
  public.admin_list_users(), public.admin_stats(), public.admin_grant_plan(uuid, text, int), public.admin_revoke_plan(uuid),
  public.admin_decide_order(bigint, boolean), public.admin_list_orders(), public.admin_delete_user(uuid), public.delete_my_account()
  to authenticated;
grant execute on function public.check_coupon(text) to anon, authenticated;

-- =====================================================================
-- SON ADIM: Sitede kendi e-postanla kayıt olduktan sonra aşağıdaki satırı
-- kendi e-postanla düzenleyip ayrıca çalıştır. Bu hesap admin olur.
--
-- update public.profiles set is_admin = true
--  where id = (select id from auth.users where email = 'SENIN@EPOSTAN.com');
-- =====================================================================
