"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type DueMember = {
  _id: string;
  memberId: string;
  fullName: string;
  mobile: string;
  email?: string;
  packageName: string;
  packageDuration: number;
  totalFees: number;
  paidFees: number;
  pendingFees: number;
  joinDate: string;
  expiryDate: string;
  daysOverdue: number;
  status: string;
};

type ApiResponse = {
  success?: boolean;
  members?: DueMember[];
  message?: string;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const dateText = (value: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

function whatsappNumber(mobile: string) {
  let number = mobile.replace(/\D/g, "");

  // Add India's country code when the stored number is a 10-digit number.
  if (number.length === 10) number = `91${number}`;

  return number;
}

export default function DueMembersPage() {
  const router = useRouter();

  const [members, setMembers] = useState<DueMember[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sendingId, setSendingId] = useState("");

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/due-members", {
        cache: "no-store",
      });
      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.success || !Array.isArray(data.members)) {
        throw new Error(data.message || "Unable to load due members.");
      }

      setMembers(data.members);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load due members."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members.filter(
      (member) =>
        member.fullName?.toLowerCase().includes(query) ||
        member.memberId?.toLowerCase().includes(query) ||
        member.mobile?.includes(query)
    );
  }, [members, search]);

  const totalPending = members.reduce(
    (sum, member) => sum + Math.max(0, member.pendingFees),
    0
  );

  const overdueMembers = members.filter(
    (member) => member.daysOverdue > 0
  ).length;

  function sendWhatsAppReminder(member: DueMember) {
    const number = whatsappNumber(member.mobile);

    if (!number || number.length < 10) {
      setError(`Invalid mobile number for ${member.fullName}.`);
      return;
    }

    const dueText =
      member.pendingFees > 0
        ? `Your pending gym membership fee is ${money(member.pendingFees)}.`
        : `Your gym membership expired on ${dateText(member.expiryDate)}.`;

    const daysText =
      member.daysOverdue > 0
        ? ` Your membership has been expired for ${member.daysOverdue} day(s).`
        : "";

    const message =
      `Hello ${member.fullName}, ${dueText}${daysText} ` +
      `Kindly clear your pending fees or renew your membership as soon as possible. ` +
      `Thank you. - Gym Management`;

    const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function sendEmailReminder(member: DueMember) {
    setError("");
    setNotice("");

    if (!member.email?.trim()) {
      setError(`${member.fullName} has no email address saved.`);
      return;
    }

    try {
      setSendingId(member._id);

      const response = await fetch("/api/due-members/reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: member._id }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Email reminder could not be sent.");
      }

      setNotice(`Email reminder sent to ${member.fullName}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Email reminder could not be sent."
      );
    } finally {
      setSendingId("");
    }
  }

  return (
    <div className="min-h-full space-y-6 bg-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm font-semibold text-blue-600">
            GYM MANAGEMENT
          </p>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Due Members
          </h1>
          <p className="mt-2 text-slate-500">
            Track pending fees, check overdue days and send member reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadMembers()}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">
            Due / Expired Members
          </p>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {members.length}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">
            Total Pending Fees
          </p>
          <p className="mt-3 text-3xl font-extrabold text-amber-700">
            {money(totalPending)}
          </p>
        </div>

        <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">
            Memberships Past Expiry
          </p>
          <p className="mt-3 text-3xl font-extrabold text-red-700">
            {overdueMembers}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <h2 className="text-xl font-extrabold text-slate-900">
            Due Members List
          </h2>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, mobile or member ID..."
            className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 sm:max-w-md"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-4">Member</th>
                <th className="px-5 py-4">Contact</th>
                <th className="px-5 py-4">Pending Fees</th>
                <th className="px-5 py-4">Expiry Date</th>
                <th className="px-5 py-4">Days Overdue</th>
                <th className="px-5 py-4">Reminders / Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredMembers.map((member) => (
                <tr key={member._id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-900">
                      {member.fullName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {member.memberId} · {member.packageName}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <p>{member.mobile}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {member.email || "No email saved"}
                    </p>
                  </td>

                  <td className="px-5 py-4 font-bold text-amber-700">
                    {money(member.pendingFees)}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    {dateText(member.expiryDate)}
                  </td>

                  <td className="px-5 py-4">
                    {member.daysOverdue > 0 ? (
                      <span className="rounded-full bg-red-50 px-3 py-1 font-semibold text-red-700">
                        {member.daysOverdue} days
                      </span>
                    ) : (
                      <span className="text-slate-500">Not expired</span>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void sendEmailReminder(member)}
                        disabled={sendingId === member._id || !member.email}
                        title={!member.email ? "No email address saved" : ""}
                        className="whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sendingId === member._id ? "Sending..." : "✉ Mail Reminder"}
                      </button>

                      <button
                        type="button"
                        onClick={() => sendWhatsAppReminder(member)}
                        className="whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-700"
                      >
                        WhatsApp Reminder
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/fees-collection?memberId=${encodeURIComponent(member._id)}`
                          )
                        }
                        className="whitespace-nowrap rounded-lg bg-slate-800 px-3 py-2 font-semibold text-white hover:bg-slate-900"
                      >
                        Collect Fees
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && filteredMembers.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    No due members found.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    Loading due members...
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