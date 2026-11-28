
"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";
import Footer from "./Footer";

type MainLayoutProps = {
  children: ReactNode;
};

export default function MainLayout({
  children,
}: MainLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  // Login page: render only the login form
  if (pathname === "/login") {
    return <>{children}</>;
  }

  const toggleSidebar = () => {
    setSidebarOpen((previous) => !previous);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9]">
      <Sidebar
        open={sidebarOpen}
        onNavigate={closeSidebar}
      />

      <div className="min-h-screen md:ml-[260px]">
        <Header onMenuClick={toggleSidebar} />

        <main className="min-h-[calc(100vh-150px)] p-4 sm:p-6">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
