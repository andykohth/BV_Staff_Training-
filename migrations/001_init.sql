create table if not exists app_kv (
  name text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists quiz_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_at timestamptz not null default now(),
  submitted_at_sgt text not null,
  staff_name text not null,
  staff_id text,
  country text not null,
  store_code text not null,
  store_name text not null,
  brand_slug text not null,
  brand_name text not null,
  score integer not null,
  total_questions integer not null,
  percentage numeric(5,2) not null,
  result text not null,
  answers_json jsonb not null,
  missed_json jsonb not null
);

create index if not exists quiz_submissions_brand_idx on quiz_submissions (brand_slug);
create index if not exists quiz_submissions_store_idx on quiz_submissions (store_code);
create index if not exists quiz_submissions_country_idx on quiz_submissions (country);
create index if not exists quiz_submissions_result_idx on quiz_submissions (result);
create index if not exists quiz_submissions_submitted_idx on quiz_submissions (submitted_at desc);

create table if not exists brand_overrides (
  slug text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists uploaded_media (
  id uuid primary key default gen_random_uuid(),
  brand_slug text not null,
  kind text not null,
  filename text not null,
  mime text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create index if not exists uploaded_media_brand_idx on uploaded_media (brand_slug, kind);
