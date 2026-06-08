export type Profile = {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
};

export type Playlist = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  is_public: boolean;
  created_at: string;
};

export type Song = {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  genre: string | null;
  external_url: string | null;
  cover_url: string | null;
  created_at: string;
};

export type PlaylistSong = {
  id: string;
  playlist_id: string;
  song_id: string;
  position: number;
  created_at: string;
};

export type PlaylistSongWithSong = PlaylistSong & {
  songs: Song | null;
};

export type PlaylistComment = {
  id: string;
  playlist_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: Pick<Profile, "display_name" | "email" | "avatar_url"> | null;
};

export type Rating = {
  id: string;
  playlist_id: string;
  user_id: string;
  rating: number;
  created_at: string;
};

export type PlaylistStats = {
  songCount: number;
  commentCount: number;
  ratingAverage: number | null;
};
