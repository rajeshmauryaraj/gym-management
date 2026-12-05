"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Member = {
  _id: string;
  memberId: string;
  fullName: string;
  mobile: string;
  email?: string;
  packageName: string;
  packageDuration: number;
  totalFees: number;
  paidFees: number;
  joinDate: string;
  expiryDate: string;
  status: string;
  deletedAt?: string | null;
};

type ApiResponse = { success?: boolean; members?: Member[]; message?: string };

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);
}

export default function RecoverMembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetch("/api/recover-members", { cache: "no-store" });
      const data = (await response.json()) as ApiResponse;
      if (!response.ok || !data.success || !Array.isArray(data.members)) {
        throw new Error(data.message || "Unable to load deleted members.");
      }
      setMembers(data.members);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadMembers(); }, [loadMembers]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return members;
    return members.filter((member) =>
      member.memberId?.toLowerCase().includes(query) ||
      member.fullName?.toLowerCase().includes(query) ||
      member.mobile?.includes(query) ||
      member.email?.toLowerCase().includes(query)
    );
  }, [members, search]);

  const restoreMember = async (member: Member) => {
    if (!window.confirm(`Activate ${member.fullName} (${member.memberId}) and move them back to Members?`)) return;
    try {
      setBusyId(member._id);
      const response = await fetch("/api/members/restore", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberMongoId: member._id }),
      });
      const data = (await response.json()) as ApiResponse;
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to restore member.");
      await loadMembers();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setBusyId(null); }
  };

  const permanentlyDeleteMember = async (member: Member) => {
    const confirmed = window.confirm(
      `Permanently delete ${member.fullName} (${member.memberId})? This member record cannot be recovered. Payment/receipt history will be retained.`
    );
    if (!confirmed) return;
    try {
      setBusyId(member._id);
      const response = await fetch("/api/members/permanent-delete", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberMongoId: member._id }),
      });
      const data = (await response.json()) as ApiResponse;
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to permanently delete member.");
      await loadMembers();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setBusyId(null); }
  };

  return (
    <div className="min-h-full space-y-6 bg-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 text-sm text-slate-500"><a href="/" className="hover:text-blue-600">Dashboard</a><span className="mx-2">/</span><a href="/members" className="hover:text-blue-600">Members</a><span className="mx-2">/</span><span>Recover Members</span></div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Recover Members</h1>
          <p className="mt-2 text-slate-500">Restore archived members or permanently delete their member records.</p>
        </div>
        <a href="/members" className="inline-flex items-center justify-center rounded-xl bg-[#10b981] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-emerald-600">← Back to Members</a>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div><h2 className="text-xl font-extrabold text-slate-900">Deleted Members List</h2><p className="mt-1 text-sm text-slate-500">{loading ? "Loading deleted members..." : `Showing ${filteredMembers.length} of ${members.length} deleted members`}</p></div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, mobile or ID..." className="min-w-0 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:w-72" />
            <button type="button" onClick={() => void loadMembers()} disabled={loading} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{loading ? "Loading..." : "↻ Refresh"}</button>
          </div>
        </div>
        {error && <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}<button type="button" onClick={() => void loadMembers()} className="ml-3 font-bold underline">Try Again</button></div>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1150px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr>
              <th className="px-5 py-4 font-semibold">Member ID</th><th className="px-5 py-4 font-semibold">Member Details</th><th className="px-5 py-4 font-semibold">Package</th><th className="px-5 py-4 font-semibold">Joining Date</th><th className="px-5 py-4 font-semibold">Expiry Date</th><th className="px-5 py-4 font-semibold">Total Fees</th><th className="px-5 py-4 font-semibold">Paid</th><th className="px-5 py-4 font-semibold">Pending</th><th className="px-5 py-4 font-semibold">Deleted On</th><th className="px-5 py-4 font-semibold">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading && <tr><td colSpan={10} className="px-5 py-12 text-center text-slate-500">Loading deleted members...</td></tr>}
              {!loading && !error && filteredMembers.map((member) => (
                <tr key={member._id} className="transition hover:bg-slate-50">
                  <td className="whitespace-nowrap px-5 py-4 font-bold text-blue-600">{member.memberId}</td>
                  <td className="px-5 py-4"><p className="whitespace-nowrap font-semibold text-slate-900">{member.fullName}</p><p className="mt-1 text-slate-500">{member.mobile}</p>{member.email && <p className="mt-1 text-xs text-slate-400">{member.email}</p>}</td>
                  <td className="whitespace-nowrap px-5 py-4"><p className="font-semibold text-slate-800">{member.packageName}</p><p className="mt-1 text-xs text-slate-500">{member.packageDuration} days</p></td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(member.joinDate)}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(member.expiryDate)}</td>
                  <td className="whitespace-nowrap px-5 py-4">{money(Number(member.totalFees || 0))}</td><td className="whitespace-nowrap px-5 py-4 font-semibold text-emerald-700">{money(Number(member.paidFees || 0))}</td><td className="whitespace-nowrap px-5 py-4 font-semibold text-amber-700">{money(Math.max(0, Number(member.totalFees || 0) - Number(member.paidFees || 0)))}</td><td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(member.deletedAt || undefined)}</td>
                  <td className="whitespace-nowrap px-5 py-4"><div className="flex items-center gap-2"><button type="button" disabled={busyId === member._id} onClick={() => void restoreMember(member)} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">{busyId === member._id ? "Please wait..." : "Activate Member"}</button><button type="button" disabled={busyId === member._id} onClick={() => void permanentlyDeleteMember(member)} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50">Delete Permanently</button></div></td>
                </tr>
              ))}
              {!loading && !error && filteredMembers.length === 0 && <tr><td colSpan={10} className="px-5 py-12 text-center text-slate-500">{members.length === 0 ? "No deleted members found." : "No deleted members match your search."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
