import { useState } from "react";
import { Link } from "react-router-dom";
import { SignIn, VinylRecord } from "@phosphor-icons/react";
import { supabase } from "../lib/supabase";
import playlistCover from "../assets/playlist-cover.png";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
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
      <section className="paper-panel grid w-full max-w-5xl overflow-hidden rounded-2xl md:grid-cols-[1fr_1.05fr]">
        <div className="relative hidden min-h-[620px] bg-[#4b1915] p-8 text-[#fff3d8] md:block">
          <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(120deg,rgba(255,255,255,.14)_1px,transparent_1px)] [background-size:18px_18px]" />
          <div className="relative flex h-full flex-col justify-between">
            <div>
              <div className="mb-6 flex items-center gap-3">
                <span className="grid h-16 w-16 place-items-center rounded-full border border-[#e5c070]/70 bg-[#1d1712] text-[#e4bd63]">
                  <VinylRecord size={42} weight="duotone" />
                </span>
                <div>
                  <p className="display-font text-3xl font-black leading-none">Playlist</p>
                  <p className="display-font text-3xl font-black leading-none">Connect</p>
                </div>
              </div>
              <p className="display-font text-xl italic text-[#efcf8c]">
                Share music. Connect people.
              </p>
            </div>

            <img
              src={playlistCover}
              alt="Record player and playlist cards"
              className="mx-auto aspect-square w-72 rotate-[-2deg] rounded-xl border border-[#e5c070]/50 object-cover shadow-2xl shadow-black/35"
            />
          </div>
        </div>

        <div className="p-6 md:p-10">
          <p className="small-label">Welcome back</p>
          <h1 className="display-font mt-2 text-4xl font-black text-[#351d17]">
            Log in to your shelf
          </h1>
          <p className="mt-2 max-w-md text-[#6c573f]">
            Continue building playlists, sharing public links, and discovering what other
            listeners are saving.
          </p>

          <form onSubmit={handleLogin} className="mt-8 flex flex-col gap-4">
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
                placeholder="Your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="ink-input"
                required
              />
            </label>

            {message ? (
              <p className="rounded-lg border border-[#8f3d2f]/20 bg-[#8f3d2f]/10 p-3 text-sm font-bold text-[#7a2f25]">
                {message}
              </p>
            ) : null}

            <button type="submit" className="olive-button" disabled={submitting}>
              <SignIn size={19} weight="bold" />
              {submitting ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="mt-6 text-sm text-[#6c573f]">
            New here?{" "}
            <Link to="/register" className="font-black text-[#7a2f25] underline">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;
