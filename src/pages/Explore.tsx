import { useEffect, useMemo, useState } from "react";
import { Compass, MagnifyingGlass, ShareNetwork } from "@phosphor-icons/react";
import Navbar from "../components/Navbar";
import PlaylistCard from "../components/PlaylistCard";
import { supabase } from "../lib/supabase";
import type { Playlist, PlaylistStats } from "../types/database";

type GenreRow = {
  playlist_id: string;
  songs: { genre: string | null } | { genre: string | null }[] | null;
};

const emptyStats: PlaylistStats = {
  songCount: 0,
  commentCount: 0,
  ratingAverage: null,
};

function makeStats(playlists: Playlist[]) {
  const stats: Record<string, PlaylistStats> = {};

  playlists.forEach((playlist) => {
    stats[playlist.id] = { ...emptyStats };
  });

  return stats;
}

function getShareUrl(playlistId: string) {
  return `${window.location.origin}/p/${playlistId}`;
}

const Explore = () => {
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [stats, setStats] = useState<Record<string, PlaylistStats>>({});
  const [playlistGenres, setPlaylistGenres] = useState<Record<string, string[]>>({});
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("All");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadExplore() {
    const { data: userData } = await supabase.auth.getUser();
    setEmail(userData.user?.email ?? null);
    setUserId(userData.user?.id ?? null);

    const { data, error } = await supabase
      .from("playlists")
      .select("*")
      .eq("is_public", true)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(`Failed to load public playlists: ${error.message}`);
      setLoading(false);
      return;
    }

    const publicPlaylists = (data ?? []) as Playlist[];
    const playlistIds = publicPlaylists.map((playlist) => playlist.id);
    const nextStats = makeStats(publicPlaylists);
    const nextGenres: Record<string, string[]> = {};

    if (playlistIds.length > 0) {
      const [songRows, commentRows, ratingRows, genreRows] = await Promise.all([
        supabase.from("playlist_songs").select("playlist_id").in("playlist_id", playlistIds),
        supabase.from("comments").select("playlist_id").in("playlist_id", playlistIds),
        supabase.from("ratings").select("playlist_id,rating").in("playlist_id", playlistIds),
        supabase
          .from("playlist_songs")
          .select("playlist_id, songs(genre)")
          .in("playlist_id", playlistIds),
      ]);

      ((songRows.data ?? []) as { playlist_id: string }[]).forEach((row) => {
        if (nextStats[row.playlist_id]) {
          nextStats[row.playlist_id].songCount += 1;
        }
      });

      ((commentRows.data ?? []) as { playlist_id: string }[]).forEach((row) => {
        if (nextStats[row.playlist_id]) {
          nextStats[row.playlist_id].commentCount += 1;
        }
      });

      const groupedRatings: Record<string, number[]> = {};
      ((ratingRows.data ?? []) as { playlist_id: string; rating: number }[]).forEach((row) => {
        groupedRatings[row.playlist_id] = groupedRatings[row.playlist_id] ?? [];
        groupedRatings[row.playlist_id].push(row.rating);
      });

      Object.entries(groupedRatings).forEach(([playlistId, ratings]) => {
        const total = ratings.reduce((sum, rating) => sum + rating, 0);
        nextStats[playlistId].ratingAverage = total / ratings.length;
      });

      ((genreRows.data ?? []) as GenreRow[]).forEach((row) => {
        const song = Array.isArray(row.songs) ? row.songs[0] : row.songs;
        const normalizedGenre = song?.genre?.trim();

        if (!normalizedGenre) {
          return;
        }

        nextGenres[row.playlist_id] = nextGenres[row.playlist_id] ?? [];

        if (!nextGenres[row.playlist_id].includes(normalizedGenre)) {
          nextGenres[row.playlist_id].push(normalizedGenre);
        }
      });
    }

    setPlaylists(publicPlaylists);
    setStats(nextStats);
    setPlaylistGenres(nextGenres);
    setLoading(false);
  }

  useEffect(() => {
    loadExplore();
  }, []);

  const genres = useMemo(() => {
    const allGenres = new Set<string>();

    Object.values(playlistGenres).forEach((items) => {
      items.forEach((item) => allGenres.add(item));
    });

    return ["All", ...Array.from(allGenres).sort()];
  }, [playlistGenres]);

  const filteredPlaylists = useMemo(() => {
    const term = search.trim().toLowerCase();

    return playlists.filter((playlist) => {
      const matchesSearch =
        !term ||
        playlist.title.toLowerCase().includes(term) ||
        playlist.description?.toLowerCase().includes(term);
      const matchesGenre =
        genre === "All" || playlistGenres[playlist.id]?.includes(genre);

      return matchesSearch && matchesGenre;
    });
  }, [genre, playlistGenres, playlists, search]);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function handleSharePlaylist(playlist: Playlist) {
    await navigator.clipboard.writeText(getShareUrl(playlist.id));
    setMessage("Public share link copied.");
  }

  return (
    <Navbar userEmail={email} onLogout={userId ? handleLogout : undefined}>
      <div className="mx-auto max-w-[1120px] space-y-6">
        <header className="paper-panel rounded-xl p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="small-label">Public crates</p>
              <h1 className="display-font mt-1 text-4xl font-black text-[#351d17] md:text-5xl">
                Explore playlists
              </h1>
              <p className="mt-2 max-w-2xl text-[#6c573f]">
                Browse public playlists, filter by genre, and open any shelf to comment
                or rate.
              </p>
            </div>
            <span className="status-chip bg-[#f3dcac] text-[#7b4a22]">
              <Compass size={16} weight="bold" />
              {playlists.length} public playlists
            </span>
          </div>
        </header>

        {message ? (
          <p className="rounded-xl border border-[#8a6c46]/25 bg-[#fff4dc] p-4 text-sm font-bold text-[#5a412a]">
            {message}
          </p>
        ) : null}

        <section className="paper-panel rounded-xl p-5">
          <div className="grid gap-3 md:grid-cols-[1fr_220px]">
            <label className="relative block">
              <MagnifyingGlass
                size={18}
                weight="bold"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7d6a50]"
              />
              <input
                className="ink-input pl-10"
                placeholder="Search public playlists..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className="ink-input"
              value={genre}
              onChange={(event) => setGenre(event.target.value)}
            >
              {genres.map((item) => (
                <option key={item} value={item}>
                  {item === "All" ? "All genres" : item}
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="paper-panel overflow-hidden rounded-xl">
          <div className="border-b border-[#6f573f]/15 p-5">
            <p className="small-label">Discovery list</p>
            <h2 className="display-font text-2xl font-black text-[#351d17]">
              Public playlist rows
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-[#6c573f]">Loading public playlists...</p>
          ) : filteredPlaylists.length === 0 ? (
            <p className="p-6 text-[#6c573f]">
              No public playlists match this search yet.
            </p>
          ) : (
            filteredPlaylists.map((playlist) => (
              <PlaylistCard
                key={playlist.id}
                playlist={playlist}
                stats={stats[playlist.id] ?? emptyStats}
                href={`/p/${playlist.id}`}
                onShare={handleSharePlaylist}
              />
            ))
          )}
        </section>

        <section className="rounded-xl border border-[#6f573f]/15 bg-[#4b1915] p-5 text-[#fff3d8]">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="small-label text-[#efcf8c]">Share the mood</p>
              <p className="display-font text-2xl font-black">Found a good shelf?</p>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#efcf8c]">
              <ShareNetwork size={18} weight="bold" />
              Open a playlist and copy its public link.
            </div>
          </div>
        </section>
      </div>
    </Navbar>
  );
};

export default Explore;
