-- Create a table for public profiles (optional, for preferences)
create table profiles (
  id uuid references auth.users not null primary key,
  updated_at timestamp with time zone,
  username text unique,
  avatar_url text,
  website text,

  constraint username_length check (char_length(username) >= 3)
);

-- Set up Row Level Security (RLS)
alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- Watchlists Table
create table watchlists (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  symbol text not null,
  asset_type text not null default 'STOCK', -- STOCK, CRYPTO
  created_at timestamp with time zone default timezone('utc'::text, now()),

  unique(user_id, symbol)
);

alter table watchlists enable row level security;

create policy "Users can view their own watchlist." on watchlists
  for select using (auth.uid() = user_id);

create policy "Users can insert into their own watchlist." on watchlists
  for insert with check (auth.uid() = user_id);

create policy "Users can delete from their own watchlist." on watchlists
  for delete using (auth.uid() = user_id);


-- Holdings Table (Portfolio)
create table holdings (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  symbol text not null,
  quantity numeric not null default 0,
  avg_price numeric not null default 0,
  asset_type text not null default 'STOCK',
  updated_at timestamp with time zone default timezone('utc'::text, now()),

  unique(user_id, symbol)
);

alter table holdings enable row level security;

create policy "Users can view their own holdings." on holdings
  for select using (auth.uid() = user_id);

create policy "Users can update their own holdings." on holdings
  for update using (auth.uid() = user_id);

create policy "Users can insert their own holdings." on holdings
  for insert with check (auth.uid() = user_id);

-- Transactions Table (History)
create table transactions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  symbol text not null,
  type text not null, -- BUY, SELL
  quantity numeric not null,
  price numeric not null,
  asset_type text not null default 'STOCK',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

alter table transactions enable row level security;

create policy "Users can view their own transactions." on transactions
  for select using (auth.uid() = user_id);

create policy "Users can insert their own transactions." on transactions
  for insert with check (auth.uid() = user_id);
