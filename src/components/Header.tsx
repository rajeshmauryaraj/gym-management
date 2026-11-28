
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type HeaderProps = {
  onMenuClick: () => void;
};

export default function Header({ onMenuClick }: HeaderProps) {
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const query = search.trim();

    if (query) {
      window.location.href = `/members?search=${encodeURIComponent(query)}`;
    }
  }

  const router = useRouter();

type DueMember = {
  _id?: string;
  memberId: string;
  fullName: string;
  pendingFees: number;
  daysOverdue: number;
};

const [dueMembers, setDueMembers] = useState<DueMember[]>([]);

useEffect(() => {
  const loadDueMembers = async () => {
    try {
      const response = await fetch("/api/due-members", {
        cache: "no-store",
      });

      const data = await response.json();

      if (response.ok && data.success && Array.isArray(data.members)) {
        setDueMembers(data.members);
      }
    } catch (error) {
      console.error("Notification due members error:", error);
    }
  };

  loadDueMembers();
}, []);

  async function handleLogout() {
    try {
      setLoggingOut(true);

      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to logout.");
      }

      setAdminOpen(false);
      window.location.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      alert("Logout failed. Please try again.");
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-[82px] w-full items-center gap-3 border-b border-slate-200 bg-white px-4 sm:gap-5 sm:px-6">

      {/* Hamburger */}
      <button
        type="button"
        aria-label="Toggle sidebar"
        onClick={onMenuClick}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl text-slate-700 transition hover:bg-slate-100"
      >
        ☰
      </button>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex-1">
        <div className="relative max-w-2xl">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl text-slate-400">
            ⌕
          </span>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search member by name, mobile or ID..."
            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
          />
        </div>
      </form>

      {/* Notifications */}
     
{/* Due Members Notifications */}
<div className="relative shrink-0">
  <button
    type="button"
    aria-label="Due Members Notifications"
    onClick={() => setNotificationsOpen(!notificationsOpen)}
    className="relative flex h-11 w-11 items-center justify-center rounded-xl text-xl text-slate-700 transition hover:bg-slate-100"
  >
    👤

    {dueMembers.length > 0 && (
      <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
        {dueMembers.length > 99 ? "99+" : dueMembers.length}
      </span>
    )}
  </button>

  {notificationsOpen && (
    <div className="absolute right-0 top-14 z-50 w-[340px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">

      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="font-bold text-slate-900">
            Due Members
          </h3>
          <p className="text-xs text-slate-500">
            {dueMembers.length} members have pending fees
          </p>
        </div>

        <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-600">
          {dueMembers.length} Due
        </span>
      </div>

      <div className="max-h-[320px] overflow-y-auto">

        {dueMembers.length > 0 ? (
          dueMembers.map((member) => (
            <button
              key={member._id || member.memberId}
              type="button"
              onClick={() => {
                setNotificationsOpen(false);
                router.push("/due-members");
              }}
              className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {member.fullName}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  ID: {member.memberId}
                </p>
              </div>

              <span className="shrink-0 rounded-full bg-red-50 px-2 py-1 text-xs font-semibold text-red-600">
                {member.daysOverdue} days overdue
              </span>
            </button>
          ))
        ) : (
          <div className="px-4 py-8 text-center">
            <span className="text-3xl">✓</span>
            <p className="mt-2 text-sm font-semibold text-slate-700">
              No Due Members
            </p>
            <p className="mt-1 text-xs text-slate-500">
              All fees are up to date.
            </p>
          </div>
        )}

      </div>

      <button
        type="button"
        onClick={() => {
          setNotificationsOpen(false);
          router.push("/due-members");
        }}
        className="w-full bg-slate-50 px-4 py-3 text-center text-sm font-bold text-emerald-700 transition hover:bg-emerald-50"
      >
        View All Due Members →
      </button>

    </div>
  )}
</div>


      {/* Admin Dropdown */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setAdminOpen(!adminOpen)}
          className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100 sm:gap-3 sm:p-2"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-700">
            A
          </span>

          <span className="hidden text-left sm:block">
            <span className="block text-sm font-bold text-slate-800">
              Admin
            </span>
            <span className="block text-xs text-emerald-600">
              Logout
            </span>
          </span>

          <span className="hidden text-xs text-slate-500 sm:block">
            ▾
          </span>
        </button>

        {adminOpen && (
          <div className="absolute right-0  z-50 w-48 rounded-xl bg-white p-2 shadow-xl">

            {/* Settings
            <button
              type="button"
              onClick={() => {
                setAdminOpen(false);
                window.location.href = "/settings";
              }}
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
            >
              ⚙ Settings
            </button> */}

            {/* Close Menu */}
            {/* <button
              type="button"
              onClick={() => setAdminOpen(false)}
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
            >
              ✕ Close menu
            </button> */}

            {/* <div className="my-2 border-t border-slate-100" /> */}

            {/* Logout - Last Button */}
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingOut ? "↻ Logging out..." : "↪ Logout"}
            </button>

          </div>
        )}
      </div>
    </header>
  );
}
