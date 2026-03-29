"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

const NOTIFICATIONS = [
  { id: 1, text: "You were added to Board: Project Alpha" },
  { id: 2, text: "Card 'Fix login bug' is due tomorrow" },
  { id: 3, text: "John commented on 'Design review'" },
];

export default function Navbar() {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <header className="flex h-11 shrink-0 items-center gap-3 bg-[#026aa7] px-4 text-white shadow-sm">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2 font-bold tracking-tight text-white hover:opacity-90">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
          <rect x="2" y="2" width="9" height="14" rx="2" />
          <rect x="13" y="2" width="9" height="9" rx="2" />
        </svg>
        <span className="text-sm font-bold">Trello</span>
      </Link>

      {/* Search — hidden on mobile */}
      <div className="hidden max-w-xs flex-1 md:block">
        <input
          type="search"
          placeholder="Search"
          className="w-full rounded border-0 bg-white/20 px-3 py-1 text-sm text-white placeholder:text-white/60 outline-none focus:bg-white/30 transition"
        />
      </div>

      <div className="flex-1" />

      {/* Desktop actions */}
      <div className="hidden items-center gap-1 sm:flex">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => { setNotifOpen((o) => !o); setProfileOpen(false); }}
            className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/20 hover:text-white transition"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-10 z-50 w-72 rounded-lg bg-white py-2 shadow-xl ring-1 ring-black/10">
              <p className="px-4 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Notifications</p>
              {NOTIFICATIONS.map((n) => (
                <div key={n.id} className="cursor-pointer px-4 py-2 text-sm text-[#172b4d] hover:bg-[#f4f5f7]">
                  {n.text}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Profile */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            aria-label="Profile menu"
            onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0055cc] text-xs font-bold text-white hover:brightness-110 transition"
          >
            U
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-10 z-50 w-44 rounded-lg bg-white py-1 shadow-xl ring-1 ring-black/10">
              <button type="button" className="w-full px-4 py-2 text-left text-sm text-[#172b4d] hover:bg-[#f4f5f7]" onClick={() => setProfileOpen(false)}>
                Profile
              </button>
              <button type="button" className="w-full px-4 py-2 text-left text-sm text-[#172b4d] hover:bg-[#f4f5f7]" onClick={() => setProfileOpen(false)}>
                Log out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      <div className="relative sm:hidden">
        <button
          type="button"
          aria-label="Menu"
          onClick={() => setMenuOpen((o) => !o)}
          className="flex h-8 w-8 items-center justify-center rounded text-white/80 hover:bg-white/20 hover:text-white transition"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        {menuOpen && (
          <div className="absolute right-0 top-10 z-50 w-56 rounded-lg bg-white py-2 shadow-xl ring-1 ring-black/10">
            <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wide text-[#5e6c84]">Notifications</p>
            {NOTIFICATIONS.map((n) => (
              <div key={n.id} className="px-4 py-2 text-sm text-[#172b4d] hover:bg-[#f4f5f7]">{n.text}</div>
            ))}
            <hr className="my-1 border-[#dfe1e6]" />
            <button type="button" className="w-full px-4 py-2 text-left text-sm text-[#172b4d] hover:bg-[#f4f5f7]" onClick={() => setMenuOpen(false)}>Profile</button>
            <button type="button" className="w-full px-4 py-2 text-left text-sm text-[#172b4d] hover:bg-[#f4f5f7]" onClick={() => setMenuOpen(false)}>Log out</button>
          </div>
        )}
      </div>
    </header>
  );
}
