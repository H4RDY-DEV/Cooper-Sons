-- Run this entire script once in the Supabase SQL Editor.
-- Tables are namespaced to avoid collisions with other projects.
begin;
create table if not exists public.cooper_products (
  id text primary key,
  name text not null check (char_length(name) between 1 and 100),
  category text not null check (category in ('Intake','Cooling','Braking','Turbo & performance','Maintenance','Other')),
  price integer not null check (price between 0 and 100000000),
  stock integer not null check (stock between 0 and 100000),
  description text not null check (char_length(description) <= 1800),
  image text not null default '' check (char_length(image) <= 600000),
  demo integer not null default 0 check (demo in (0,1)),
  "createdAt" timestamptz not null default now()
);
create table if not exists public.cooper_enquiries (
  id text primary key,
  name text not null check(char_length(name) <= 100),
  email text not null check(char_length(email) <= 150),
  phone text not null check(char_length(phone) <= 40),
  vehicle text not null check(char_length(vehicle) <= 120),
  registration text not null default '' check(char_length(registration) <= 20),
  service text not null check(char_length(service) <= 180),
  date text not null default '' check(char_length(date) <= 20),
  notes text not null default '' check(char_length(notes) <= 2500),
  status text not null default 'New' check (status in ('New','Contacted','Closed')),
  "createdAt" timestamptz not null default now()
);
create table if not exists public.cooper_setup (key text primary key);
alter table public.cooper_products enable row level security;
alter table public.cooper_enquiries enable row level security;
alter table public.cooper_setup enable row level security;
-- The browser never connects to these tables directly.
revoke all on public.cooper_products, public.cooper_enquiries, public.cooper_setup from anon, authenticated;
grant select, insert, update, delete on public.cooper_products, public.cooper_enquiries, public.cooper_setup to service_role;
create index if not exists cooper_products_created_idx on public.cooper_products ("createdAt" desc);
create index if not exists cooper_enquiries_created_idx on public.cooper_enquiries ("createdAt" desc);
-- Seed clearly labelled example products only on the first run. Re-running SQL will not restore items the owner deleted.
do $$
begin
  if not exists (select 1 from public.cooper_setup where key='initial-catalogue-v1') then
    insert into public.cooper_products (id,name,category,price,stock,description,image,demo)
    values
    ('example-1','Performance Air Intake','Intake',14999,1,'High-flow intake kit. Check vehicle fitment before ordering.','/intake.webp',1),
    ('example-2','Aluminium Intercooler','Cooling',29999,1,'Front-mount performance cooling upgrade. Fitment to be confirmed.','/intercooler.webp',1),
    ('example-3','Performance Brake Kit','Braking',24999,1,'Upgraded brake hardware. Vehicle-specific options available.','/brakes.webp',1),
    ('example-4','Turbocharger Upgrade','Turbo & performance',59999,1,'Performance turbo upgrade options for compatible VAG vehicles.','/turbo.webp',1)
    on conflict (id) do nothing;
    insert into public.cooper_setup (key) values ('initial-catalogue-v1') on conflict do nothing;
  end if;
end $$;
commit;
notify pgrst, 'reload schema';
