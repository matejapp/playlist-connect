import { useState } from "react";
import { ChatCircle, Star } from "@phosphor-icons/react";
import type { PlaylistComment } from "../types/database";

type CommentBoxProps = {
  comments: PlaylistComment[];
  currentUserId: string | null;
  ratingAverage: number | null;
  userRating: number | null;
  onCommentSubmit: (content: string) => Promise<void>;
  onRate: (rating: number) => Promise<void>;
  submittingComment: boolean;
  submittingRating: boolean;
};

const CommentBox = ({
  comments,
  currentUserId,
  ratingAverage,
  userRating,
  onCommentSubmit,
  onRate,
  submittingComment,
  submittingRating,
}: CommentBoxProps) => {
  const [content, setContent] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!content.trim()) {
      return;
    }

    await onCommentSubmit(content);
    setContent("");
  }

  return (
    <section className="paper-panel rounded-xl p-5">
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="small-label">Community shelf</p>
          <h2 className="display-font text-2xl font-black text-[#351d17]">
            Comments & ratings
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="status-chip bg-[#f3dcac] text-[#7b4a22]">
            <Star size={15} weight="fill" />
            {ratingAverage ? `${ratingAverage.toFixed(1)} average` : "No ratings yet"}
          </span>
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => onRate(rating)}
              disabled={!currentUserId || submittingRating}
              className={`grid h-9 w-9 place-items-center rounded-full border text-sm font-black transition ${
                userRating && rating <= userRating
                  ? "border-[#c88a2b] bg-[#d59b38] text-white"
                  : "border-[#6f573f]/20 bg-[#fff9e9] text-[#6f573f] hover:border-[#c88a2b]"
              }`}
              title={currentUserId ? `Rate ${rating}` : "Login to rate"}
            >
              {rating}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mb-5 flex flex-col gap-3">
        <textarea
          className="ink-input min-h-24"
          placeholder={currentUserId ? "Leave a comment..." : "Login to comment"}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          disabled={!currentUserId}
        />
        <button
          className="olive-button self-start"
          type="submit"
          disabled={!currentUserId || submittingComment}
        >
          <ChatCircle size={18} weight="bold" />
          {submittingComment ? "Posting..." : "Post comment"}
        </button>
      </form>

      <div className="divide-y divide-[#6f573f]/15">
        {comments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#6f573f]/25 p-4 text-sm text-[#6c573f]">
            No comments yet. Be the first listener to leave a note.
          </p>
        ) : (
          comments.map((comment) => {
            const author =
              comment.profiles?.display_name ||
              comment.profiles?.email ||
              "Playlist listener";

            return (
              <article key={comment.id} className="py-4">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#351d17]">{author}</p>
                  <p className="text-xs text-[#8b7659]">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </p>
                </div>
                <p className="text-sm leading-6 text-[#5d4935]">{comment.content}</p>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};

export default CommentBox;
