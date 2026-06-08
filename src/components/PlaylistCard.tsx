import { Link } from "react-router-dom";
import {
  ChatCircle,
  GlobeHemisphereWest,
  LockKey,
  MusicNotes,
  ShareNetwork,
  Star,
  Trash,
} from "@phosphor-icons/react";
import type { Playlist, PlaylistStats } from "../types/database";
import playlistCover from "../assets/playlist-cover.png";

type PlaylistCardProps = {
  playlist: Playlist;
  stats?: PlaylistStats;
  href: string;
  onDelete?: (playlist: Playlist) => void;
  onShare?: (playlist: Playlist) => void;
};

const PlaylistCard = ({ playlist, stats, href, onDelete, onShare }: PlaylistCardProps) => {
  const description = playlist.description?.trim() || "No description yet.";

  return (
    <article className="group grid gap-4 border-b border-[#5b4734]/15 px-3 py-4 transition hover:bg-[#fff5df]/70 md:grid-cols-[74px_1fr_auto] md:items-center">
      <Link to={href} className="block">
        <img
          src={playlistCover}
          alt=""
          className="aspect-square w-20 rounded-lg border border-[#5b4734]/20 object-cover md:w-[74px]"
        />
      </Link>

      <Link to={href} className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="display-font text-xl font-black text-[#351d17]">
            {playlist.title}
          </h3>
          <span
            className={
              playlist.is_public
                ? "status-chip status-chip-public"
                : "status-chip status-chip-private"
            }
          >
            {playlist.is_public ? (
              <GlobeHemisphereWest size={14} weight="bold" />
            ) : (
              <LockKey size={14} weight="bold" />
            )}
            {playlist.is_public ? "Public" : "Private"}
          </span>
        </div>

        <p className="line-clamp-2 mt-1 max-w-2xl text-sm text-[#6c573f]">{description}</p>

        <div className="mt-3 flex flex-wrap gap-4 text-sm text-[#7d6a50]">
          <span className="inline-flex items-center gap-1">
            <MusicNotes size={16} weight="bold" />
            {stats?.songCount ?? 0} songs
          </span>
          <span className="inline-flex items-center gap-1">
            <Star size={16} weight="fill" className="text-[#c88a2b]" />
            {stats?.ratingAverage ? stats.ratingAverage.toFixed(1) : "No ratings"}
          </span>
          <span className="inline-flex items-center gap-1">
            <ChatCircle size={16} weight="bold" />
            {stats?.commentCount ?? 0}
          </span>
        </div>
      </Link>

      <div className="flex flex-wrap items-center gap-2 md:justify-end">
        {onShare && playlist.is_public ? (
          <button
            type="button"
            onClick={() => onShare(playlist)}
            className="ghost-button px-3 py-2 text-sm"
            title="Copy public share link"
          >
            <ShareNetwork size={17} weight="bold" />
            Share
          </button>
        ) : null}

        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(playlist)}
            className="danger-button px-3 py-2 text-sm"
            title="Delete playlist"
          >
            <Trash size={17} weight="bold" />
            Delete
          </button>
        ) : null}
      </div>
    </article>
  );
};

export default PlaylistCard;
