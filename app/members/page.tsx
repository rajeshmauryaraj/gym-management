
"use client";


import { useCallback, useEffect, useMemo, useState } from "react";

type Member = {
  _id?: string;
  memberId: string;
  fullName: string;
  mobile: string;
  email?: string;
  gender?: string;
  packageName: string;
  packageDuration: number;
  totalFees: number;
  paidFees: number;
  joinDate: string;
  expiryDate: string;
  status: string;
};

type ApiResponse = {
  success?: boolean;
  members?: Member[];
  message?: string;
};

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/members", {
        method: "GET",
        cache: "no-store",
      });

      const text = await response.text();

      let data: ApiResponse;

      try {
        data = JSON.parse(text) as ApiResponse;
      } catch {
        throw new Error("API returned an invalid response. Please try again.");
      }

      if (!response.ok || !data.success || !Array.isArray(data.members)) {
        throw new Error(data.message || "Unable to load members.");
      }

      setMembers(data.members);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const handleArchiveMember = async (member: Member) => {
    if (!member._id) {
      alert("Member ID is missing. Please refresh and try again.");
      return;
    }

    const confirmed = window.confirm(
      `Move ${member.fullName} (${member.memberId}) to Recover Members?\n\nThe member will not be permanently deleted.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(member._id);
      const response = await fetch("/api/members/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberMongoId: member._id }),
      });
      const data = (await response.json()) as ApiResponse;
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to move member to Recover Members.");
      }
      await loadMembers();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members.filter((member) => {
      const matchesSearch =
        !query ||
        member.memberId?.toLowerCase().includes(query) ||
        member.fullName?.toLowerCase().includes(query) ||
        member.mobile?.includes(query) ||
        member.email?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" || member.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [members, search, statusFilter]);

  const totalDue = (member: Member) =>
    Math.max(
      0,
      Number(member.totalFees || 0) - Number(member.paidFees || 0)
    );

  const activeCount = members.filter(
    (member) =>
      member.status === "Active" &&
      new Date(member.expiryDate) >= new Date()
  ).length;

  const dueCount = members.filter((member) => totalDue(member) > 0).length;

  return (
    <div className="min-h-full space-y-6 bg-slate-100 p-4 sm:p-6 lg:p-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 text-sm text-slate-500">
            <a href="/" className="hover:text-blue-600">
              Dashboard
            </a>
            <span className="mx-2">/</span>
            <span>Members</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            All Members
          </h1>

          <p className="mt-2 text-slate-500">
            View and search all registered gym members.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <a
            href="/recover-members"
            className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white px-5 py-3 font-bold text-rose-700 shadow-sm transition hover:bg-rose-50"
          >
            Deleted Members
          </a>
          <a
            href="/add-member"
            className="inline-flex items-center justify-center rounded-xl bg-[#10b981] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-[#3478f6]"
          >
            + Add New Member
          </a>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-600">
            Total Members
          </p>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {members.length}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-600">
            Active Members
          </p>
          <p className="mt-3 text-3xl font-extrabold text-emerald-700">
            {activeCount}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-600">
            Members with Pending Fees
          </p>
          <p className="mt-3 text-3xl font-extrabold text-amber-700">
            {dueCount}
          </p>
        </div>
      </div>

      {/* Members table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Members List
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? "Loading members..."
                : `Showing ${filteredMembers.length} of ${members.length} members`}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, mobile or ID..."
              className="min-w-0 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:w-72"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Expired">Expired</option>
            </select>

            <button
              type="button"
              onClick={() => void loadMembers()}
              disabled={loading}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>
        </div>

        {error && (
          <div className="m-5 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void loadMembers()}
              className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Member ID</th>
                <th className="px-5 py-4 font-semibold">Member Details</th>
                <th className="px-5 py-4 font-semibold">Package</th>
                <th className="px-5 py-4 font-semibold">Joining Date</th>
                <th className="px-5 py-4 font-semibold">Expiry Date</th>
                <th className="px-5 py-4 font-semibold">Total Fees</th>
                <th className="px-5 py-4 font-semibold">Paid</th>
                <th className="px-5 py-4 font-semibold">Pending</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td
                    colSpan={10}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    Loading registered members...
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                filteredMembers.map((member) => (
                  <tr
                    key={member._id || member.memberId}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-bold text-blue-600">
                      {member.memberId}
                    </td>

                    <td className="px-5 py-4">
                      <p className="whitespace-nowrap font-semibold text-slate-900">
                        {member.fullName}
                      </p>
                      <p className="mt-1 text-slate-500">{member.mobile}</p>
                      {member.email && (
                        <p className="mt-1 text-xs text-slate-400">
                          {member.email}
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {member.packageName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {member.packageDuration} days
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatDate(member.joinDate)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {formatDate(member.expiryDate)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-medium">
                      {money(Number(member.totalFees || 0))}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-emerald-700">
                      {money(Number(member.paidFees || 0))}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-amber-700">
                      {money(totalDue(member))}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          member.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {member.status || "Unknown"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        type="button"
                        onClick={() => void handleArchiveMember(member)}
                        disabled={!member._id || deletingId === member._id}
                        className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === member._id ? "Moving..." : "Delete"}
                      </button>&ensp;
                      <a
  href={`/add-member?edit=${member._id}`}
  className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
>
  Edit
</a>
                    </td>
                  </tr>
                ))}

              {!loading && !error && filteredMembers.length === 0 && (
                <tr>
                  <td
                    colSpan={10}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    {members.length === 0
                      ? "No members registered yet. Click Add New Member to get started."
                      : "No members match your search or selected status."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
