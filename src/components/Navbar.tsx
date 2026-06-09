import type { ReactNode } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  CassetteTape,
  Compass,
  House,
  MusicNotes,
  SignOut,
  UserCircle,
  VinylRecord,
} from "@phosphor-icons/react";
import sidebarPoster from "../assets/sidebar-poster.png";

type NavbarProps = {
  userEmail: string | null;
  onLogout?: () => void;
  children: ReactNode;
};

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: House },
  { to: "/explore", label: "Explore", icon: Compass },
];

const Navbar = ({ userEmail, onLogout, children }: NavbarProps) => {
  return (
    <div className="min-h-screen bg-[#f8edd9] text-[#342018]">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[280px_1fr]">
        <aside className="relative overflow-hidden bg-[#4b1915] text-[#fff3d8] lg:min-h-screen">
          <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(120deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:18px_18px]" />

          <div className="relative flex h-full flex-col gap-8 p-5 lg:p-7">
            <Link to="/dashboard" className="flex items-center gap-3">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-[#e5c070]/70 bg-[#1d1712] text-[#e4bd63]">
                <VinylRecord size={36} weight="duotone" />
              </span>
              <div>
                <p className="display-font text-2xl font-black leading-none tracking-wide">
                  Playlist
                </p>
                <p className="display-font text-2xl font-black leading-none tracking-wide">
                  Connect
                </p>
              </div>
            </Link>

            <p className="display-font border-b border-[#7f5148] pb-6 text-sm italic text-[#efcf8c]">
              Share music. Connect people.
            </p>

            <nav className="flex flex-col gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      [
                        "flex items-center gap-3 rounded-lg px-4 py-3 font-bold transition",
                        isActive
                          ? "bg-[#fff4dd] text-[#4b1915] shadow-sm"
                          : "text-[#fff2d7] hover:bg-[#643028]",
                      ].join(" ")
                    }
                  >
                    <Icon size={21} weight="bold" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="mt-auto hidden lg:block">
              <div className="rotate-[-2deg] rounded-lg border border-[#e9c985]/70 bg-[#f9e7bd] p-3 shadow-xl shadow-black/20">
                <img
                  src={sidebarPoster}
                  alt="Vintage record player poster"
                  className="aspect-[3/4] w-full rounded-md object-cover"
                />
                <p className="display-font mt-3 text-base font-bold leading-tight text-[#4b1915]">
                  Good music.
                  <br />
                  Good people.
                  <br />
                  Good times.
                </p>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-20 border-b border-[#35251d]/15 bg-[#1f1914]/95 text-[#fff3d8] backdrop-blur">
            <div className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between lg:px-8">
              <div className="flex items-center gap-3">
                <CassetteTape size={26} weight="duotone" className="text-[#e0aa4c]" />
                <span className="small-label text-[#f1ca83]">Music shelf library</span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="hidden items-center gap-2 rounded-full border border-[#fff1d6]/15 bg-[#fff6e8]/10 px-3 py-2 md:flex">
                  <UserCircle size={24} weight="duotone" />
                  <div className="leading-tight">
                    <p className="text-sm font-bold">{userEmail ?? "Guest listener"}</p>
                    <p className="text-xs text-[#d2b98a]">Playlist Connect</p>
                  </div>
                </div>

                {onLogout ? (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="ghost-button border-[#fff1d6]/20 bg-[#fff6e8]/10 text-[#fff3d8] hover:bg-[#fff6e8]/20"
                  >
                    <SignOut size={18} weight="bold" />
                    Logout
                  </button>
                ) : (
                  <Link to="/login" className="ghost-button border-[#fff1d6]/20 bg-[#fff6e8]/10 text-[#fff3d8]">
                    <MusicNotes size={18} weight="bold" />
                    Login
                  </Link>
                )}
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 px-4 py-6 md:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
