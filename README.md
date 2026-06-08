# Playlist Connect

Playlist Connect is a cloud playlist-sharing web app built with React, Vite, TypeScript, Supabase, and Tailwind CSS.

Users can register, log in, create playlists, add songs, make playlists public or private, share public playlist links, explore public playlists, comment, and leave 1-5 ratings.

The interface uses a cozy retro record-shop style with warm paper surfaces, burgundy navigation, olive controls, and vintage music artwork.

## Features

- Email/password registration and login with Supabase Auth
- Protected dashboard for logged-in users
- Create, edit, delete, and search personal playlists
- Public/private playlist visibility
- Shareable public playlist pages
- Add, remove, and reorder songs inside playlists
- Explore page for public playlists
- Filter public playlists by genre
- Comments on playlists
- 1-5 playlist ratings
- Responsive retro/cozy UI

## Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Supabase Auth
- Supabase Postgres
- React Router
- Phosphor Icons

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd playlist-connect
```

### 2. Install dependencies

```bash
npm install
```

On Windows PowerShell, if `npm` is blocked by execution policy, use:

```bash
npm.cmd install
```

### 3. Add environment variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Use the Supabase **publishable** key. Do not use the `service_role` key or any `sb_secret_...` key in the browser.

The app also supports these older variable names if needed:

```env
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_SUPABASE_KEY=your_supabase_anon_key
```

### 4. Run the development server

```bash
npm run dev
```

Windows PowerShell:

```bash
npm.cmd run dev
```

Open:

```text
http://localhost:5173
```

## Supabase Tables

The app expects these tables:

- `profiles`
- `playlists`
- `songs`
- `playlist_songs`
- `comments`
- `ratings`

Expected core columns:

```sql
profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  avatar_url text,
  created_at timestamptz default now()
);

playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text,
  is_public boolean default true,
  created_at timestamptz default now()
);

songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null,
  album text,
  genre text,
  external_url text,
  cover_url text,
  created_at timestamptz default now()
);

playlist_songs (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  song_id uuid not null references songs(id) on delete cascade,
  position integer not null default 1,
  created_at timestamptz default now(),
  unique (playlist_id, song_id)
);

comments (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

ratings (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  created_at timestamptz default now(),
  unique (playlist_id, user_id)
);
```

## Row Level Security

Enable RLS for all public tables. At minimum, policies should allow:

- Users to create, read, update, and delete their own playlists
- Anyone to read public playlists
- Playlist owners to add, remove, and reorder songs in their playlists
- Authenticated users to comment and rate
- Users to update their own rating for a playlist

## Available Scripts

```bash
npm run dev
```

Starts the local development server.

```bash
npm run build
```

Creates a production build.

```bash
npm run lint
```

Runs ESLint.

```bash
npm run preview
```

Previews the production build locally.

## Deployment

The easiest free deployment path is Vercel:

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Add the Supabase environment variables in Vercel project settings.
4. Deploy.

Required Vercel environment variables:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

## Project Structure

```text
src/
  assets/       Generated cozy retro artwork
  components/   Shared UI components
  lib/          Supabase client
  pages/        App routes and screens
  types/        Shared TypeScript data types
```

## Notes

- This app stores song metadata and external links, not audio files.
- Public playlists are accessible through `/p/:id`.
- Private playlists should only be visible to their owner through Supabase RLS.
