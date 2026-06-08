import { useState } from "react";
import { Link } from "react-router-dom";
import { UserCirclePlus, VinylRecord } from "@phosphor-icons/react";
import { supabase } from "../lib/supabase";
import playlistCover from "../assets/playlist-cover.png";

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    setSubmitting(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    window.location.href = "/dashboard";
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-8">
      <section className="paper-panel grid w-full max-w-5xl overflow-hidden rounded-2xl md:grid-cols-[1.05fr_1fr]">
        <div className="p-6 md:p-10">
          <p className="small-label">Start your collection</p>
          <h1 className="display-font mt-2 text-4xl font-black text-[#351d17]">
            Create a listener account
          </h1>
          <p className="mt-2 max-w-md text-[#6c573f]">
            Save playlists, make them public when you want, and let other listeners
            comment and rate.
          </p>

          <form onSubmit={handleRegister} className="mt-8 flex flex-col gap-4">
            <label className="flex flex-col gap-2">
              <span className="font-bold text-[#4a2a20]">Email</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="ink-input"
                required
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="font-bold text-[#4a2a20]">Password</span>
              <input
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="ink-input"
                minLength={6}
                required
              />
            </label>

            {message ? (
              <p className="rounded-lg border border-[#8f3d2f]/20 bg-[#8f3d2f]/10 p-3 text-sm font-bold text-[#7a2f25]">
                {message}
              </p>
            ) : null}

            <button type="submit" className="olive-button" disabled={submitting}>
              <UserCirclePlus size={19} weight="bold" />
              {submitting ? "Creating account..." : "Register"}
            </button>
          </form>

          <p className="mt-6 text-sm text-[#6c573f]">
            Already have an account?{" "}
            <Link to="/login" className="font-black text-[#7a2f25] underline">
              Login
            </Link>
          </p>
        </div>

        <div className="relative hidden min-h-[620px] bg-[#4b1915] p-8 text-[#fff3d8] md:block">
          <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(120deg,rgba(255,255,255,.14)_1px,transparent_1px)] [background-size:18px_18px]" />
          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-16 w-16 place-items-center rounded-full border border-[#e5c070]/70 bg-[#1d1712] text-[#e4bd63]">
                <VinylRecord size={42} weight="duotone" />
              </span>
              <div>
                <p className="display-font text-3xl font-black leading-none">Playlist</p>
                <p className="display-font text-3xl font-black leading-none">Connect</p>
              </div>
            </div>

            <img
              src={playlistCover}
              alt="Record player and playlist cards"
              className="mx-auto aspect-square w-72 rotate-[2deg] rounded-xl border border-[#e5c070]/50 object-cover shadow-2xl shadow-black/35"
            />
          </div>
        </div>
      </section>
    </main>
  );
};

export default Register;
