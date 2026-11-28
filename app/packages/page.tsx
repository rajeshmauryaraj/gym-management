
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type GymPackage = {
  _id: string;
  name: string;
  duration: number;
  fees: number;
  isActive: boolean;
};

const emptyForm = {
  name: "",
  duration: "30",
  fees: "0",
};

export default function PackagesPage() {
  const [packages, setPackages] = useState<GymPackage[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPackages = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/packages", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load packages.");
      }

      setPackages(data.packages);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load packages."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPackages();
  }, [loadPackages]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setMessage("");
  }

  function startEdit(pkg: GymPackage) {
    setEditingId(pkg._id);
    setForm({
      name: pkg.name,
      duration: String(pkg.duration),
      fees: String(pkg.fees),
    });
    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const url = editingId
        ? `/api/packages/${editingId}`
        : "/api/packages";

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          duration: Number(form.duration),
          fees: Number(form.fees),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save package.");
      }

      setMessage(data.message || "Package saved successfully.");
      setForm(emptyForm);
      setEditingId(null);
      await loadPackages();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save package."
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePackage(pkg: GymPackage) {
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/packages/${pkg._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !pkg.isActive }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update package.");
      }

      setMessage(
        `${pkg.name} ${!pkg.isActive ? "activated" : "deactivated"} successfully.`
      );
      await loadPackages();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update package."
      );
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-7">
          <p className="text-sm font-bold tracking-wider text-blue-600">
            GYM MANAGEMENT
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            Packages
          </h1>
          <p className="mt-2 text-slate-500">
            Create and manage your gym membership packages.
          </p>
        </div>

        {(error || message) && (
          <div
            role="status"
            className={`mb-5 rounded-xl border p-4 text-sm font-medium ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {error || message}
          </div>
        )}

        <section className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-bold text-slate-900">
            {editingId ? "Edit Package" : "Add New Package"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Set the package name, duration and total fee.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Package Name *
              </label>
              <input
                className={inputClass}
                placeholder="e.g. Monthly"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                required
                maxLength={60}
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-700">
                Duration (Days) *
              </label>
              <input
                className={inputClass}
                type="number"
                min="1"
                step="1"
                value={form.duration}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, duration: e.target.value }))
                }
                required
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-700">
                Package Fees (₹) *
              </label>
              <input
                className={inputClass}
                type="number"
                min="0"
                step="1"
                value={form.fees}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fees: e.target.value }))
                }
                required
              />
            </div>

            <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#10b981] px-6 py-3 font-bold text-white hover:bg-[#3478f6] disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Package"
                    : "+ Add Package"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Membership Packages
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {packages.length} package(s) configured
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadPackages()}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <p className="p-8 text-center text-slate-500">
              Loading packages...
            </p>
          ) : packages.length === 0 ? (
            <p className="p-8 text-center text-slate-500">
              No packages found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-6 py-4 font-bold">Package</th>
                    <th className="px-6 py-4 font-bold">Duration</th>
                    <th className="px-6 py-4 font-bold">Fees</th>
                    <th className="px-6 py-4 font-bold">Status</th>
                    <th className="px-6 py-4 font-bold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {packages.map((pkg) => (
                    <tr key={pkg._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-5 font-bold text-slate-900">
                        {pkg.name}
                      </td>
                      <td className="px-6 py-5 text-slate-600">
                        {pkg.duration} days
                      </td>
                      <td className="px-6 py-5 font-bold text-slate-900">
                        ₹{pkg.fees.toLocaleString("en-IN")}
                      </td>
                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            pkg.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {pkg.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(pkg)}
                            className="rounded-lg bg-blue-50 px-3 py-2 font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void togglePackage(pkg)}
                            className={`rounded-lg px-3 py-2 font-semibold ${
                              pkg.isActive
                                ? "bg-red-50 text-red-700 hover:bg-red-100"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {pkg.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
