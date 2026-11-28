
"use client";

export default function Footer() {
  return (
    <footer className="w-full border-t border-slate-200 bg-white px-4 py-5 sm:px-6">
      <div className="flex flex-col items-center justify-between gap-2 text-center text-[16px] text-[#000000] sm:flex-row sm:text-left">
        <p>
          © {new Date().getFullYear()} Gym Management System.
          All rights reserved.
        </p>

        <p>
          Developed By{" "}
          Raj.
        </p>
      </div>
    </footer>
    
  );
}
