import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  GlobeHemisphereWest,
  LinkSimple,
  LockKey,
  PencilSimple,
  Trash,
} from "@phosphor-icons/react";
import CommentBox from "../components/CommentBox";
import Navbar from "../components/Navbar";
import SongForm, { type SongFormValues } from "../components/SongForm";
import { supabase } from "../lib/supabase";
import type {
  Playlist,
  PlaylistComment,
  PlaylistSongWithSong,
  Rating,
  Song,
} from "../types/database";
import playlistCover from "../assets/playlist-cover.png";

type PlaylistDetailProps = {
  publicMode?: boolean;
};

type RawPlaylistSong = Omit<PlaylistSongWithSong, "songs"> & {
  songs: Song | Song[] | null;
};

function normalizePlaylistSongs(rows: RawPlaylistSong[]) {
  return rows.map((row) => ({
    ...row,
    songs: Array.isArray(row.songs) ? row.songs[0] ?? null : row.songs,
  }));
}

function getShareUrl(playlistId: string) {
  return `${window.location.origin}/p/${playlistId}`;
}

const PlaylistDetail = ({ publicMode = false }: PlaylistDetailProps) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songs, setSongs] = useState<PlaylistSongWithSong[]>([]);
  const [comments, setComments] = useState<PlaylistComment[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIsPublic, setEditIsPublic] = useState(true);
  const [savingPlaylist, setSavingPlaylist] = useState(false);
  const [submittingSong, setSubmittingSong] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [submittingRating, setSubmittingRating] = useState(false);

  const isOwner = Boolean(playlist && currentUserId && playlist.user_id === currentUserId);
  const ratingAverage = useMemo(() => {
    if (ratings.length === 0) {
      return null;
    }

    return ratings.reduce((total, rating) => total + rating.rating, 0) / ratings.length;
  }, [ratings]);
  const userRating = ratings.find((rating) => rating.user_id === currentUserId)?.rating ?? null;

  async function loadPlaylist(showLoader = true) {
    if (!id) {
      navigate("/dashboard");
      return;
    }

    if (showLoader) {
      setLoading(true);
    }

    const { data: userData } = await supabase.auth.getUser();
    setCurrentUserId(userData.user?.id ?? null);
    setCurrentUserEmail(userData.user?.email ?? null);

    const { data: playlistData, error: playlistError } = await supabase
      .from("playlists")
      .select("*")
      .eq("id", id)
      .single();

    if (playlistError) {
      setMessage(`Failed to load playlist: ${playlistError.message}`);
      setLoading(false);
      return;
    }

    const loadedPlaylist = playlistData as Playlist;
    setPlaylist(loadedPlaylist);
    setEditTitle(loadedPlaylist.title);
    setEditDescription(loadedPlaylist.description ?? "");
    setEditIsPublic(loadedPlaylist.is_public);

    const [songRows, commentRows, ratingRows] = await Promise.all([
      supabase
        .from("playlist_songs")
        .select("*, songs(*)")
        .eq("playlist_id", id)
        .order("position", { ascending: true }),
      supabase
        .from("comments")
        .select("*")
        .eq("playlist_id", id)
        .order("created_at", { ascending: false }),
      supabase.from("ratings").select("*").eq("playlist_id", id),
    ]);

    if (songRows.error) {
      setMessage(`Failed to load songs: ${songRows.error.message}`);
    } else {
      setSongs(normalizePlaylistSongs((songRows.data ?? []) as RawPlaylistSong[]));
    }

    if (commentRows.error) {
      setMessage(`Failed to load comments: ${commentRows.error.message}`);
    } else {
      setComments((commentRows.data ?? []) as PlaylistComment[]);
    }

    if (ratingRows.error) {
      setMessage(`Failed to load ratings: ${ratingRows.error.message}`);
    } else {
      setRatings((ratingRows.data ?? []) as Rating[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadPlaylist();
    // Reload when the route id changes; form actions call loadPlaylist explicitly after mutations.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  async function handleUpdatePlaylist(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!playlist) {
      return;
    }

    if (!editTitle.trim()) {
      setMessage("Playlist title is required.");
      return;
    }

    setSavingPlaylist(true);
    setMessage("");

    const { data, error } = await supabase
      .from("playlists")
      .update({
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        is_public: editIsPublic,
      })
      .eq("id", playlist.id)
      .select()
      .single();

    setSavingPlaylist(false);

    if (error) {
      setMessage(`Failed to update playlist: ${error.message}`);
      return;
    }

    setPlaylist(data as Playlist);
    setMessage("Playlist updated.");
  }

  async function handleDeletePlaylist() {
    if (!playlist) {
      return;
    }

    const confirmed = window.confirm(`Delete "${playlist.title}"?`);

    if (!confirmed) {
      return;
    }

    const { error } = await supabase.from("playlists").delete().eq("id", playlist.id);

    if (error) {
      setMessage(`Failed to delete playlist: ${error.message}`);
      return;
    }

    navigate("/dashboard");
  }

  async function handleAddSong(values: SongFormValues) {
    if (!id) {
      return false;
    }

    if (!values.title.trim() || !values.artist.trim()) {
      setMessage("Song title and artist are required.");
      return false;
    }

    setSubmittingSong(true);
    setMessage("");

    const { data: songData, error: songError } = await supabase
      .from("songs")
      .insert({
        title: values.title.trim(),
        artist: values.artist.trim(),
        album: values.album.trim() || null,
        genre: values.genre.trim() || null,
        external_url: values.externalUrl.trim() || null,
        cover_url: values.coverUrl.trim() || null,
      })
      .select()
      .single();

    if (songError) {
      setSubmittingSong(false);
      setMessage(`Failed to create song: ${songError.message}`);
      return false;
    }

    const song = songData as Song;
    const nextPosition = songs.length + 1;
    const { error: linkError } = await supabase.from("playlist_songs").insert({
      playlist_id: id,
      song_id: song.id,
      position: nextPosition,
    });

    setSubmittingSong(false);

    if (linkError) {
      setMessage(`Song was created, but could not be linked: ${linkError.message}`);
      return false;
    }

    await loadPlaylist(false);
    setMessage("Song added to playlist.");
    return true;
  }

  async function handleRemoveSong(playlistSongId: string) {
    const { error } = await supabase
      .from("playlist_songs")
      .delete()
      .eq("id", playlistSongId);

    if (error) {
      setMessage(`Failed to remove song: ${error.message}`);
      return;
    }

    await loadPlaylist(false);
    setMessage("Song removed.");
  }

  async function handleMoveSong(index: number, direction: -1 | 1) {
    const current = songs[index];
    const target = songs[index + direction];

    if (!current || !target) {
      return;
    }

    const [currentUpdate, targetUpdate] = await Promise.all([
      supabase
        .from("playlist_songs")
        .update({ position: target.position })
        .eq("id", current.id),
      supabase
        .from("playlist_songs")
        .update({ position: current.position })
        .eq("id", target.id),
    ]);

    if (currentUpdate.error || targetUpdate.error) {
      setMessage(currentUpdate.error?.message ?? targetUpdate.error?.message ?? "Move failed.");
      return;
    }

    await loadPlaylist(false);
  }

  async function handleCommentSubmit(content: string) {
    if (!id || !currentUserId) {
      setMessage("Login to comment.");
      return;
    }

    setSubmittingComment(true);

    const { error } = await supabase.from("comments").insert({
      playlist_id: id,
      user_id: currentUserId,
      content: content.trim(),
    });

    setSubmittingComment(false);

    if (error) {
      setMessage(`Failed to post comment: ${error.message}`);
      return;
    }

    await loadPlaylist(false);
  }

  async function handleRate(rating: number) {
    if (!id || !currentUserId) {
      setMessage("Login to rate.");
      return;
    }

    setSubmittingRating(true);

    const { error } = await supabase.from("ratings").upsert(
      {
        playlist_id: id,
        user_id: currentUserId,
        rating,
      },
      { onConflict: "playlist_id,user_id" },
    );

    setSubmittingRating(false);

    if (error) {
      setMessage(`Failed to save rating: ${error.message}`);
      return;
    }

    await loadPlaylist(false);
  }

  async function handleShare() {
    if (!playlist) {
      return;
    }

    if (!playlist.is_public) {
      setMessage("Make the playlist public before sharing it.");
      return;
    }

    await navigator.clipboard.writeText(getShareUrl(playlist.id));
    setMessage("Public share link copied.");
  }

  if (loading) {
    return (
      <Navbar userEmail={currentUserEmail} onLogout={currentUserId ? handleLogout : undefined}>
        <div className="paper-panel rounded-xl p-6">Loading playlist...</div>
      </Navbar>
    );
  }

  if (!playlist) {
    return (
      <Navbar userEmail={currentUserEmail} onLogout={currentUserId ? handleLogout : undefined}>
        <div className="paper-panel rounded-xl p-6">Playlist not found.</div>
      </Navbar>
    );
  }

  return (
    <Navbar userEmail={currentUserEmail} onLogout={currentUserId ? handleLogout : undefined}>
      <div className="mx-auto grid max-w-[1220px] gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Link
            to={publicMode ? "/explore" : "/dashboard"}
            className="inline-flex items-center gap-2 text-sm font-black text-[#6b3b2e]"
          >
            <ArrowLeft size={18} weight="bold" />
            {publicMode ? "Back to explore" : "Back to dashboard"}
          </Link>

          {message ? (
            <p className="rounded-xl border border-[#8a6c46]/25 bg-[#fff4dc] p-4 text-sm font-bold text-[#5a412a]">
              {message}
            </p>
          ) : null}

          <header className="paper-panel overflow-hidden rounded-xl">
            <div className="grid gap-5 p-5 md:grid-cols-[140px_1fr]">
              <img
                src={playlistCover}
                alt=""
                className="aspect-square w-full max-w-[160px] rounded-xl border border-[#6f573f]/20 object-cover"
              />
              <div className="min-w-0">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span
                    className={
                      playlist.is_public
                        ? "status-chip status-chip-public"
                        : "status-chip status-chip-private"
                    }
                  >
                    {playlist.is_public ? (
                      <GlobeHemisphereWest size={15} weight="bold" />
                    ) : (
                      <LockKey size={15} weight="bold" />
                    )}
                    {playlist.is_public ? "Public playlist" : "Private playlist"}
                  </span>
                  {isOwner ? (
                    <span className="status-chip bg-[#f3dcac] text-[#7b4a22]">
                      Your shelf
                    </span>
                  ) : null}
                </div>

                <h1 className="display-font text-4xl font-black text-[#351d17] md:text-5xl">
                  {playlist.title}
                </h1>
                <p className="mt-3 max-w-3xl text-[#6c573f]">
                  {playlist.description || "No description yet."}
                </p>

                <div className="mt-5 flex flex-wrap gap-3 text-sm font-bold text-[#6c573f]">
                  <span>{songs.length} songs</span>
                  <span>{comments.length} comments</span>
                  <span>{ratingAverage ? `${ratingAverage.toFixed(1)} rating` : "No ratings"}</span>
                </div>
              </div>
            </div>
          </header>

          {isOwner ? (
            <section className="paper-panel rounded-xl p-5">
              <p className="small-label">Add to playlist</p>
              <h2 className="display-font mb-4 text-2xl font-black text-[#351d17]">
                Add a song
              </h2>
              <SongForm onSubmit={handleAddSong} submitting={submittingSong} />
            </section>
          ) : null}

          <section className="paper-panel overflow-hidden rounded-xl">
            <div className="border-b border-[#6f573f]/15 p-5">
              <p className="small-label">Track list</p>
              <h2 className="display-font text-2xl font-black text-[#351d17]">
                Songs
              </h2>
            </div>

            {songs.length === 0 ? (
              <p className="p-6 text-[#6c573f]">
                No songs yet. {isOwner ? "Add the first one above." : "This playlist is still empty."}
              </p>
            ) : (
              <div className="divide-y divide-[#6f573f]/15">
                {songs.map((playlistSong, index) => {
                  const song = playlistSong.songs;

                  return (
                    <article
                      key={playlistSong.id}
                      className="grid gap-4 px-5 py-4 md:grid-cols-[54px_1fr_auto] md:items-center"
                    >
                      <img
                        src={song?.cover_url || playlistCover}
                        alt=""
                        className="h-14 w-14 rounded-lg border border-[#6f573f]/20 object-cover"
                      />

                      <div className="min-w-0">
                        <h3 className="font-black text-[#351d17]">
                          {playlistSong.position}. {song?.title ?? "Untitled song"}
                        </h3>
                        <p className="text-sm text-[#6c573f]">
                          {song?.artist ?? "Unknown artist"}
                          {song?.album ? ` · ${song.album}` : ""}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                          {song?.genre ? (
                            <span className="rounded-full bg-[#f3dcac] px-2 py-1 text-[#76501f]">
                              {song.genre}
                            </span>
                          ) : null}
                          {song?.external_url ? (
                            <a
                              href={song.external_url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-full bg-[#e8edd3] px-2 py-1 text-[#536437]"
                            >
                              Open link
                            </a>
                          ) : null}
                        </div>
                      </div>

                      {isOwner ? (
                        <div className="flex flex-wrap gap-2 md:justify-end">
                          <button
                            type="button"
                            onClick={() => handleMoveSong(index, -1)}
                            disabled={index === 0}
                            className="ghost-button px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                            title="Move up"
                          >
                            <ArrowUp size={16} weight="bold" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSong(index, 1)}
                            disabled={index === songs.length - 1}
                            className="ghost-button px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                            title="Move down"
                          >
                            <ArrowDown size={16} weight="bold" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSong(playlistSong.id)}
                            className="danger-button px-3 py-2"
                            title="Remove song"
                          >
                            <Trash size={16} weight="bold" />
                          </button>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <CommentBox
            comments={comments}
            currentUserId={currentUserId}
            ratingAverage={ratingAverage}
            userRating={userRating}
            onCommentSubmit={handleCommentSubmit}
            onRate={handleRate}
            submittingComment={submittingComment}
            submittingRating={submittingRating}
          />
        </div>

        <aside className="space-y-6">
          <section className="paper-panel rounded-xl p-5">
            <p className="small-label">Share link</p>
            <h2 className="display-font mt-1 text-2xl font-black text-[#351d17]">
              Public page
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6c573f]">
              Public playlists can be opened by anyone with the link.
            </p>

            <button type="button" onClick={handleShare} className="olive-button mt-4 w-full">
              <LinkSimple size={18} weight="bold" />
              Copy share link
            </button>
          </section>

          {isOwner ? (
            <section className="paper-panel rounded-xl p-5">
              <p className="small-label">Playlist settings</p>
              <h2 className="display-font mt-1 text-2xl font-black text-[#351d17]">
                Edit details
              </h2>

              <form onSubmit={handleUpdatePlaylist} className="mt-4 flex flex-col gap-3">
                <input
                  className="ink-input"
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                  placeholder="Playlist title"
                />
                <textarea
                  className="ink-input min-h-28"
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                  placeholder="Description"
                />
                <label className="flex items-center justify-between gap-3 rounded-lg border border-[#6f573f]/20 bg-[#fff9e8] px-3 py-3 font-bold text-[#4a2a20]">
                  Public playlist
                  <input
                    type="checkbox"
                    checked={editIsPublic}
                    onChange={(event) => setEditIsPublic(event.target.checked)}
                    className="h-5 w-5 accent-[#536437]"
                  />
                </label>
                <button className="olive-button" type="submit" disabled={savingPlaylist}>
                  <PencilSimple size={18} weight="bold" />
                  {savingPlaylist ? "Saving..." : "Save changes"}
                </button>
              </form>

              <button
                type="button"
                onClick={handleDeletePlaylist}
                className="danger-button mt-4 w-full"
              >
                <Trash size={18} weight="bold" />
                Delete playlist
              </button>
            </section>
          ) : null}
        </aside>
      </div>
    </Navbar>
  );
};

export default PlaylistDetail;
