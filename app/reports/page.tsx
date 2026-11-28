
"use client";

import { useCallback, useEffect, useState } from "react";

type PaymentRow = {
  _id: string;
  receiptNumber: string;
  memberName: string;
  memberId: string;
  amount: number;
  paymentDate: string | null;
  note: string;
};

type MemberRow = {
  _id: string;
  memberId: string;
  fullName: string;
  mobile: string;
  joinDate: string | null;
  expiryDate: string | null;
  pending: number;
};

type ReportData = {
  success: boolean;
  message?: string;
  summary: {
    totalMembers: number;
    activeMembers: number;
    expiredMembers: number;
    pendingFees: number;
    totalCollected: number;
  };
  payments: PaymentRow[];
  recentMembers: MemberRow[];
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const dateText = (value: string | null) => {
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

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reportType, setReportType] = useState("payments");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const response = await fetch(`/api/reports?${params.toString()}`, {
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load reports.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  function exportCSV() {
    if (!data) return;

    const rows =
      reportType === "payments"
        ? [
            ["Receipt", "Member", "Member ID", "Amount", "Payment Date", "Note"],
            ...data.payments.map((p) => [
              p.receiptNumber,
              p.memberName,
              p.memberId,
              String(p.amount),
              dateText(p.paymentDate),
              p.note,
            ]),
          ]
        : [
            ["Member ID", "Name", "Mobile", "Join Date", "Expiry Date", "Pending"],
            ...data.recentMembers.map((m) => [
              m.memberId,
              m.fullName,
              m.mobile,
              dateText(m.joinDate),
              dateText(m.expiryDate),
              String(m.pending),
            ]),
          ];

    const csv = rows
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\r\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `gym-${reportType}-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const summary = data?.summary;

  const cards = [
    {
      title: "Total Members",
      value: summary?.totalMembers ?? 0,
      icon: "👥",
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Active Members",
      value: summary?.activeMembers ?? 0,
      icon: "💪",
      color: "bg-green-50 text-green-700",
    },
    {
      title: "Expired Members",
      value: summary?.expiredMembers ?? 0,
      icon: "⏰",
      color: "bg-red-50 text-red-700",
    },
    {
      title: "Pending Fees",
      value: money(summary?.pendingFees ?? 0),
      icon: "₹",
      color: "bg-amber-50 text-amber-700",
    },
    {
      title: "Collection (Selected Dates)",
      value: money(summary?.totalCollected ?? 0),
      icon: "📈",
      color: "bg-purple-50 text-purple-700",
    },
  ];

  return (
    <main className="min-h-full space-y-6 bg-slate-100 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-blue-600">
            Gym Management
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Reports
          </h1>
          <p className="mt-2 text-slate-500">
            Review member activity, collections and pending fees.
          </p>
        </div>

        <button
          onClick={() => void loadReports()}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          ↻ Refresh
        </button>
      </header>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => (
          <article
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                {card.title}
              </span>
              <span className={`rounded-xl px-3 py-2 ${card.color}`}>
                {card.icon}
              </span>
            </div>
            <p className="mt-4 text-2xl font-extrabold text-slate-900">
              {loading ? "…" : card.value}
            </p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Report Filters
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select a date range to filter payment records.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm font-semibold text-slate-700">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-3 font-normal"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              To
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-3 font-normal"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Report Type
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-normal"
              >
                <option value="payments">Fees Collection</option>
                <option value="members">Members</option>
              </select>
            </label>

            <button
              onClick={exportCSV}
              disabled={!data}
              className="self-end rounded-xl bg-[#10b981] px-5 py-3 font-bold text-white hover:bg-[#3478f6] disabled:opacity-50"
            >
              ↓ Export CSV
            </button>
          </div>
        </div>
      </section>

      {reportType === "payments" ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-xl font-bold text-slate-900">
              Fees Collection Report
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Recorded payments within the selected date range.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-4">Receipt No.</th>
                  <th className="px-5 py-4">Member</th>
                  <th className="px-5 py-4">Member ID</th>
                  <th className="px-5 py-4">Payment Date</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      Loading report…
                    </td>
                  </tr>
                ) : !data?.payments.length ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      No payment records found for these dates.
                    </td>
                  </tr>
                ) : (
                  data.payments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 font-semibold">{p.receiptNumber}</td>
                      <td className="px-5 py-4">{p.memberName}</td>
                      <td className="px-5 py-4">{p.memberId}</td>
                      <td className="px-5 py-4">{dateText(p.paymentDate)}</td>
                      <td className="px-5 py-4 font-bold text-green-700">
                        {money(p.amount)}
                      </td>
                      <td className="px-5 py-4">{p.note || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-xl font-bold text-slate-900">Members Report</h2>
            <p className="mt-1 text-sm text-slate-500">
              Recently registered members and their pending balances.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-4">Member ID</th>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Mobile</th>
                  <th className="px-5 py-4">Join Date</th>
                  <th className="px-5 py-4">Expiry Date</th>
                  <th className="px-5 py-4">Pending Fees</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      Loading report…
                    </td>
                  </tr>
                ) : !data?.recentMembers.length ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      No members found.
                    </td>
                  </tr>
                ) : (
                  data.recentMembers.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 font-semibold">{m.memberId}</td>
                      <td className="px-5 py-4">{m.fullName}</td>
                      <td className="px-5 py-4">{m.mobile}</td>
                      <td className="px-5 py-4">{dateText(m.joinDate)}</td>
                      <td className="px-5 py-4">{dateText(m.expiryDate)}</td>
                      <td className="px-5 py-4 font-bold text-amber-700">
                        {money(m.pending)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
