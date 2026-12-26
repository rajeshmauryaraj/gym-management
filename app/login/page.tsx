
"use client";
import Image from "next/image";

import { useState, type FormEvent } from "react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Invalid username or password.");
      }

      window.location.replace("/");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f1f5f9] p-4 sm:p-6">

      {/* Background Decorations */}
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="absolute -bottom-40 -right-32 h-[450px] w-[450px] rounded-full bg-blue-200/40 blur-3xl" />

      <div className="relative grid w-full max-w-[1050px] overflow-hidden rounded-[28px] bg-white shadow-[0_25px_80px_rgba(15,23,42,0.12)] lg:min-h-[650px] lg:grid-cols-2">

        {/* Left Branding Section */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-[#172635] p-[30px] text-white lg:flex">

          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border-[45px] border-emerald-400/10" />
          <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full border-[55px] border-emerald-400/10" />

          {/* Logo */}
          <div className="relative z-10 flex items-center gap-3 justify-center">
            {/* <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400 text-4xl font-bold text-[#172635]">
              +
            </div> */}

            <div>
             <div className="flex items-center">
  <Image
    src="/images/logo.webp"
    alt="Gym Management"
    width={140}
    height={60}
    priority
    className="h-auto w-[140px] object-contain"
  />
</div>
            </div>
          </div>

          {/* Main Content */}
          <div className="relative z-10 pt-[20px] pb-[20px]">
            {/* <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[2px] text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Admin Portal
            </span> */}

            <h2 className="mt-1 text-[35px] font-extrabold leading-[1.2] xl:text-[35px]">
              Manage Your Gym.
              <span className="mt-2 block text-emerald-400">
                Grow Your Business.
              </span>
            </h2>

            <p className="mt-[20px] max-w-md text-base leading-7 text-[#FFFFFF]">
              Your complete gym management solution. Manage members,
              track fees, monitor memberships and keep everything
              organized in one place.
            </p>

            {/* Feature Cards */}
            <div className="mt-[20px] grid grid-cols-2 gap-3">
              {[
                ["♙", "Member Management"],
                ["₹", "Fees Tracking"],
                ["◷", "Due Reminders"],
                ["▤", "Reports & Insights"],
              ].map(([icon, label]) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-400/15 text-xl text-emerald-400">
                    {icon}
                  </span>
                  <span className="text-sm font-medium text-slate-200">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-[16px] text-[#FFFFFF]">
            © {new Date().getFullYear()} Gym Management. All rights reserved.
          </p>
        </section>

        {/* Right Login Section */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-16">

          <div className="w-full max-w-[410px]">

            {/* Mobile Logo */}
            <div className="mb-10 flex items-center justify-center gap-3 lg:hidden">
             
              {/* <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#172635] text-3xl font-bold text-emerald-400">
                +
              </div>
              <div>
                <h1 className="text-xl font-extrabold leading-tight text-[#172635]">
                  GYM
                  <br />
                  MANAGEMENT
                </h1>
              </div> */}
              <div className="flex items-center">
  <Image
    src="/images/logo.webp"
    alt="Gym Management"
    width={120}
    height={50}
    priority
    className="h-auto w-[120px] object-contain"
  />
</div>

            </div>

            <div className="mb-9 text-center">
              {/* <div className="mx-auto mb-5 flex h-25 w-25 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600">
  <img
    src="/images/logo.webp"
    alt="Login"
    className="h-full w-full object-contain"
  />
</div> */}

              <h2 className="text-3xl font-extrabold tracking-tight text-[#172635] sm:text-4xl">
                Welcome Back!
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                Sign in to access your gym management dashboard.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">

              {/* Username */}
              <div>
                <label
                  htmlFor="username"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Username
                </label>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-400">
                    ♙
                  </span>

                  <input
                    id="username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="h-[54px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-400">
                    ♧
                  </span>

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-[54px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-14 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500 transition hover:text-emerald-600"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </div>
              )}

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="flex h-[56px] w-full items-center justify-center gap-3 rounded-xl bg-[#0d9870] px-5 text-base font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-[#087e5d] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard
                    <span className="text-xl">→</span>
                  </>
                )}
              </button>

            </form>

            <p className="mt-8 text-center text-xs text-slate-400 lg:hidden">
              © {new Date().getFullYear()} Gym Management
            </p>

          </div>
        </section>

      </div>
    </main>
  );
}
