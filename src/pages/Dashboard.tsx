import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  GlobeHemisphereWest,
  MagnifyingGlass,
  Plus,
  ShareNetwork,
} from "@phosphor-icons/react";
import Navbar from "../components/Navbar";
import PlaylistCard from "../components/PlaylistCard";
import { supabase } from "../lib/supabase";
import type { Playlist, PlaylistStats } from "../types/database";
import playlistCover from "../assets/playlist-cover.png";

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

function shareUrl(playlistId: string) {
  return `${window.location.origin}/p/${playlistId}`;
}

const Dashboard = () => {
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [publicPlaylists, setPublicPlaylists] = useState<Playlist[]>([]);
  const [stats, setStats] = useState<Record<string, PlaylistStats>>({});
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  async function loadStats(playlistRows: Playlist[]) {
    const playlistIds = playlistRows.map((playlist) => playlist.id);
    const nextStats = makeStats(playlistRows);

    if (playlistIds.length === 0) {
      setStats(nextStats);
      return;
    }

    const [songRows, commentRows, ratingRows] = await Promise.all([
      supabase.from("playlist_songs").select("playlist_id").in("playlist_id", playlistIds),
      supabase.from("comments").select("playlist_id").in("playlist_id", playlistIds),
      supabase.from("ratings").select("playlist_id,rating").in("playlist_id", playlistIds),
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

    const ratingsByPlaylist: Record<string, number[]> = {};
    ((ratingRows.data ?? []) as { playlist_id: string; rating: number }[]).forEach((row) => {
      ratingsByPlaylist[row.playlist_id] = ratingsByPlaylist[row.playlist_id] ?? [];
      ratingsByPlaylist[row.playlist_id].push(row.rating);
    });

    Object.entries(ratingsByPlaylist).forEach(([playlistId, ratings]) => {
      const total = ratings.reduce((sum, rating) => sum + rating, 0);
      nextStats[playlistId].ratingAverage = total / ratings.length;
    });

    setStats(nextStats);
  }

  async function loadDashboard() {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      window.location.href = "/login";
      return;
    }

    setEmail(userData.user.email ?? "");
    setUserId(userData.user.id);

    const [{ data: playlistData, error }, { data: publicData }] = await Promise.all([
      supabase
        .from("playlists")
        .select("*")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("playlists")
        .select("*")
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(4),
    ]);

    if (error) {
      setMessage(`Failed to load playlists: ${error.message}`);
      setLoading(false);
      return;
    }

    const ownPlaylists = (playlistData ?? []) as Playlist[];
    setPlaylists(ownPlaylists);
    setPublicPlaylists((publicData ?? []) as Playlist[]);
    await loadStats(ownPlaylists);
    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
    // Dashboard data should load once on entry; user-triggered changes update state directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPlaylists = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return playlists;
    }

    return playlists.filter((playlist) => {
      return (
        playlist.title.toLowerCase().includes(term) ||
        playlist.description?.toLowerCase().includes(term)
      );
    });
  }, [playlists, search]);

  async function handleCreatePlaylist(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim()) {
      setMessage("Playlist title is required.");
      return;
    }

    setCreating(true);
    setMessage("");

    const { data, error } = await supabase
      .from("playlists")
      .insert({
        title: title.trim(),
        description: description.trim() || null,
        is_public: isPublic,
        user_id: userId,
      })
      .select()
      .single();

    setCreating(false);

    if (error) {
      setMessage(`Failed to create playlist: ${error.message}`);
      return;
    }

    const createdPlaylist = data as Playlist;
    const nextPlaylists = [createdPlaylist, ...playlists];
    setPlaylists(nextPlaylists);
    setStats((current) => ({ ...current, [createdPlaylist.id]: { ...emptyStats } }));
    setTitle("");
    setDescription("");
    setIsPublic(true);
    setMessage("Playlist created. The shelf has room for one more.");
  }

  async function handleDeletePlaylist(playlist: Playlist) {
    const confirmed = window.confirm(`Delete "${playlist.title}"?`);

    if (!confirmed) {
      return;
    }

    const { error } = await supabase.from("playlists").delete().eq("id", playlist.id);

    if (error) {
      setMessage(`Failed to delete playlist: ${error.message}`);
      return;
    }

    setPlaylists((current) => current.filter((item) => item.id !== playlist.id));
    setMessage("Playlist deleted.");
  }

  async function handleSharePlaylist(playlist: Playlist) {
    await navigator.clipboard.writeText(shareUrl(playlist.id));
    setMessage("Public share link copied.");
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  if (loading) {
    return (
      <Navbar userEmail={email || null} onLogout={handleLogout}>
        <div className="paper-panel rounded-xl p-6">Loading your record shelf...</div>
      </Navbar>
    );
  }

  const latestPublic = playlists.find((playlist) => playlist.is_public);

  return (
    <Navbar userEmail={email} onLogout={handleLogout}>
      <div className="mx-auto grid max-w-[1220px] gap-6 xl:grid-cols-[1fr_330px]">
        <div className="min-w-0 space-y-6">
          <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="small-label">Welcome back</p>
              <h1 className="display-font mt-1 text-4xl font-black text-[#351d17] md:text-5xl">
                Your playlist desk
              </h1>
              <p className="mt-2 max-w-2xl text-[#6c573f]">
                Create, share, and discover playlists from one cozy cloud shelf.
              </p>
            </div>

            <div className="rounded-lg border border-[#8a6c46]/25 bg-[#fff4dc] px-4 py-3 text-sm font-bold text-[#5a412a]">
              {playlists.length} saved playlists
            </div>
          </header>

          {message ? (
            <p className="rounded-xl border border-[#8a6c46]/25 bg-[#fff4dc] p-4 text-sm font-bold text-[#5a412a]">
              {message}
            </p>
          ) : null}

          <section className="paper-panel rounded-xl p-5">
            <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="small-label">New record</p>
                <h2 className="display-font text-2xl font-black text-[#351d17]">
                  Create a new playlist
                </h2>
              </div>
              <span className="status-chip status-chip-public">
                <GlobeHemisphereWest size={15} weight="bold" />
                Cloud ready
              </span>
            </div>

            <form onSubmit={handleCreatePlaylist} className="grid gap-4 lg:grid-cols-[1fr_1fr_220px]">
              <input
                className="ink-input"
                placeholder="Playlist title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              <textarea
                className="ink-input min-h-28 lg:min-h-0"
                placeholder="Description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
              <div className="flex flex-col justify-between gap-3">
                <label className="flex items-center justify-between gap-3 rounded-lg border border-[#6f573f]/20 bg-[#fff9e8] px-3 py-3 font-bold text-[#4a2a20]">
                  Public
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(event) => setIsPublic(event.target.checked)}
                    className="h-5 w-5 accent-[#536437]"
                  />
                </label>
                <button type="submit" className="olive-button" disabled={creating}>
                  <Plus size={18} weight="bold" />
                  {creating ? "Creating..." : "Create playlist"}
                </button>
              </div>
            </form>
          </section>

          <section className="paper-panel overflow-hidden rounded-xl">
            <div className="flex flex-col gap-4 border-b border-[#6f573f]/15 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="small-label">Your playlists</p>
                <h2 className="display-font text-2xl font-black text-[#351d17]">
                  Record shelf
                </h2>
              </div>
              <label className="relative block w-full max-w-sm">
                <MagnifyingGlass
                  size={18}
                  weight="bold"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7d6a50]"
                />
                <input
                  className="ink-input pl-10"
                  placeholder="Search playlists..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>

            {filteredPlaylists.length === 0 ? (
              <div className="p-8 text-center text-[#6c573f]">
                <img
                  src={playlistCover}
                  alt=""
                  className="mx-auto mb-4 h-24 w-24 rounded-xl object-cover opacity-90"
                />
                <p className="display-font text-2xl font-black text-[#351d17]">
                  No playlists found
                </p>
                <p className="mt-1">Create your first playlist or adjust the search.</p>
              </div>
            ) : (
              filteredPlaylists.map((playlist) => (
                <PlaylistCard
                  key={playlist.id}
                  playlist={playlist}
                  stats={stats[playlist.id] ?? emptyStats}
                  href={`/playlists/${playlist.id}`}
                  onDelete={handleDeletePlaylist}
                  onShare={handleSharePlaylist}
                />
              ))
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="paper-panel rounded-xl p-5">
            <p className="small-label">Share shelf</p>
            <h2 className="display-font mt-1 text-2xl font-black text-[#351d17]">
              Your latest public playlist
            </h2>

            {latestPublic ? (
              <div className="mt-4">
                <div className="flex gap-3">
                  <img
                    src={playlistCover}
                    alt=""
                    className="h-20 w-20 rounded-lg border border-[#6f573f]/20 object-cover"
                  />
                  <div>
                    <p className="font-black text-[#351d17]">{latestPublic.title}</p>
                    <p className="mt-1 text-sm text-[#6c573f]">Public playlist</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSharePlaylist(latestPublic)}
                  className="olive-button mt-4 w-full"
                >
                  <ShareNetwork size={18} weight="bold" />
                  Copy share link
                </button>
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-[#6c573f]">
                Make one playlist public and it will appear here with a shareable link.
              </p>
            )}
          </section>

          <section className="paper-panel rounded-xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="small-label">Explore</p>
                <h2 className="display-font text-2xl font-black text-[#351d17]">
                  Public playlists
                </h2>
              </div>
              <Link to="/explore" className="text-[#536437]" title="View explore page">
                <ArrowRight size={24} weight="bold" />
              </Link>
            </div>

            <div className="divide-y divide-[#6f573f]/15">
              {publicPlaylists.length === 0 ? (
                <p className="py-4 text-sm text-[#6c573f]">No public playlists yet.</p>
              ) : (
                publicPlaylists.map((playlist) => (
                  <Link
                    key={playlist.id}
                    to={`/p/${playlist.id}`}
                    className="block py-3 transition hover:text-[#7a2f25]"
                  >
                    <p className="font-black">{playlist.title}</p>
                    <p className="line-clamp-2 text-sm text-[#6c573f]">
                      {playlist.description || "Public playlist"}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </section>
        </aside>
      </div>
    </Navbar>
  );
};

export default Dashboard;
