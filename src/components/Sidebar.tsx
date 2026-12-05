
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";

const menuItems = [
  { name: "Dashboard", href: "/", icon: "⌂" },
  { name: "Add Member", href: "/add-member", icon: "♙" },
  { name: "Members", href: "/members", icon: "♟" },
   { name: "Recover Members", href: "/recover-members", icon: "♟" },
  { name: "Fees Collection", href: "/fees-collection", icon: "₹" },
  { name: "Print Receipt", href: "/print-receipt", icon: "₹" },
  { name: "Due Members", href: "/due-members", icon: "◷" },
  { name: "Packages", href: "/packages", icon: "▣" },
  { name: "Reports", href: "/reports", icon: "▤" },
  { name: "Change Password", href: "/change-password", icon: "🔒︎" },
];

type SidebarProps = {
  open: boolean;
  onNavigate?: () => void;
};

export default function Sidebar({
  open,
  onNavigate,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
    });

    if (!response.ok) {
      throw new Error("Logout failed");
    }

    router.replace("/login");
    router.refresh();
  } catch (error) {
    console.error("Logout error:", error);
  }
};

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onNavigate}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col
        bg-[#172635] text-white transition-transform duration-300
        ${open ? "translate-x-0" : "-translate-x-full"}
        md:translate-x-0`}
      >
        {/* Logo */}
        <Link
          href="/"
          onClick={onNavigate}
          className="flex h-[98px] shrink-0 items-center gap-3
          border-b border-white/10 px-6"
        >
          <span className="text-5xl font-bold text-emerald-400">
           <img
  src="/images/logo.svg"
  alt="Logo"
  className="h-12 w-auto object-contain brightness-0 invert"
/>
          </span>

          <span className="text-[16px] font-[700] leading-6">
            GYM MANAGEMENT
          </span>
        </Link>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-5">
          {menuItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(item.href + "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`relative flex min-h-[55px] items-center
                gap-5 px-7 transition-colors
                ${
                  active
                    ? "bg-[#104a43] font-semibold text-white"
                    : "text-slate-200 hover:bg-white/5"
                }`}
              >
                {active && (
                  <span className="absolute inset-y-0 left-0 w-1 bg-emerald-400" />
                )}

                <span className="w-5 text-center text-xl">
                  {item.icon}
                </span>

                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Admin footer */}
        {/* <div className="flex h-[78px] shrink-0 items-center gap-3
        border-t border-white/10 px-6">
          <div className="flex h-11 w-11 items-center justify-center
          rounded-full border border-slate-500 bg-slate-700
          text-lg font-bold">
            A
          </div>

          <div>
            <p className="font-bold">Admin</p>

            <p className="mt-1 flex items-center gap-2 text-sm text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Online
            </p>
          </div>
        </div> */}
      </aside>
    </>
  );
}
