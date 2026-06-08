import { useState } from "react";
import { Plus } from "@phosphor-icons/react";

export type SongFormValues = {
  title: string;
  artist: string;
  album: string;
  genre: string;
  externalUrl: string;
  coverUrl: string;
};

type SongFormProps = {
  onSubmit: (values: SongFormValues) => Promise<boolean>;
  submitting: boolean;
};

const emptyValues: SongFormValues = {
  title: "",
  artist: "",
  album: "",
  genre: "",
  externalUrl: "",
  coverUrl: "",
};

const SongForm = ({ onSubmit, submitting }: SongFormProps) => {
  const [values, setValues] = useState<SongFormValues>(emptyValues);

  function updateField(field: keyof SongFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const completed = await onSubmit(values);

    if (completed) {
      setValues(emptyValues);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2">
      <input
        className="ink-input"
        placeholder="Song title"
        value={values.title}
        onChange={(event) => updateField("title", event.target.value)}
        required
      />
      <input
        className="ink-input"
        placeholder="Artist"
        value={values.artist}
        onChange={(event) => updateField("artist", event.target.value)}
        required
      />
      <input
        className="ink-input"
        placeholder="Album"
        value={values.album}
        onChange={(event) => updateField("album", event.target.value)}
      />
      <input
        className="ink-input"
        placeholder="Genre"
        value={values.genre}
        onChange={(event) => updateField("genre", event.target.value)}
      />
      <input
        className="ink-input md:col-span-2"
        placeholder="Spotify / YouTube link"
        type="url"
        value={values.externalUrl}
        onChange={(event) => updateField("externalUrl", event.target.value)}
      />
      <input
        className="ink-input md:col-span-2"
        placeholder="Cover image URL"
        type="url"
        value={values.coverUrl}
        onChange={(event) => updateField("coverUrl", event.target.value)}
      />
      <button className="olive-button md:col-span-2" type="submit" disabled={submitting}>
        <Plus size={18} weight="bold" />
        {submitting ? "Adding song..." : "Add song"}
      </button>
    </form>
  );
};

export default SongForm;
