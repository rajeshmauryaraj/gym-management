
"use client";

import { useEffect, useMemo, useState } from "react";

type Member = {
  _id: string;
  memberId: string;
  fullName: string;
  mobile: string;
  packageName: string;
  totalFees: number;
  paidFees: number;
};

type Payment = {
  _id: string;
  receiptNumber: string;
  member: string | { _id?: string };
  memberId: string;
  memberName: string;
  mobile: string;
  amount: number;
  packageName: string;
  paymentDate: string;
  newExpiryDate: string;
};

function dateFormat(value: string) {
  return value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
}

export default function PrintReceiptListPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [membersResponse, paymentsResponse] = await Promise.all([
          fetch("/api/members", { cache: "no-store" }),
          fetch("/api/payments", { cache: "no-store" }),
        ]);

        const [membersData, paymentsData] = await Promise.all([
          membersResponse.json(),
          paymentsResponse.json(),
        ]);

        if (!membersResponse.ok || !membersData.success) {
          throw new Error(membersData.message || "Unable to load members.");
        }

        if (!paymentsResponse.ok || !paymentsData.success) {
          throw new Error(paymentsData.message || "Unable to load payments.");
        }

        setMembers(membersData.members || []);
        setPayments(paymentsData.payments || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load receipt history."
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return members.filter((member) =>
      [member.fullName, member.memberId, member.mobile].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [members, search]);

  function paymentsForMember(member: Member) {
    return payments
      .filter((payment) => {
        const paymentMemberId =
          typeof payment.member === "string"
            ? payment.member
            : payment.member?._id;

        return (
          paymentMemberId === member._id ||
          payment.memberId === member.memberId
        );
      })
      .sort(
        (a, b) =>
          new Date(b.paymentDate).getTime() -
          new Date(a.paymentDate).getTime()
      );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-7">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-700">
              Gym Management
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              Print Receipt
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Select a member to view all deposited fees and print individual invoices.
            </p>
          </div>

          <div className="rounded-xl border bg-white px-4 py-3">
            <p className="text-xs text-slate-500">Total Members</p>
            <p className="text-2xl font-bold">{members.length}</p>
          </div>
        </div>

        <div className="mb-5 rounded-2xl border bg-white p-4 shadow-sm">
          <label
            htmlFor="member-search"
            className="mb-2 block text-sm font-semibold"
          >
            Search Member
          </label>
          <input
            id="member-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, member ID or mobile..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {loading && (
          <div className="rounded-xl border bg-white p-8 text-center">
            Loading members and payment history...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-5 py-4">Member</th>
                    <th className="px-5 py-4">Mobile</th>
                    <th className="px-5 py-4">Total Fees</th>
                    <th className="px-5 py-4">Paid</th>
                    <th className="px-5 py-4">Invoices</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMembers.map((member) => {
                    const memberPayments = paymentsForMember(member);
                    const expanded = expandedId === member._id;

                    return (
                      <FragmentRow
                        key={member._id}
                        member={member}
                        payments={memberPayments}
                        expanded={expanded}
                        onToggle={() =>
                          setExpandedId(expanded ? "" : member._id)
                        }
                      />
                    );
                  })}

                  {filteredMembers.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-slate-500"
                      >
                        No members found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function FragmentRow({
  member,
  payments,
  expanded,
  onToggle,
}: {
  member: Member;
  payments: Payment[];
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr className="hover:bg-slate-50">
        <td className="px-5 py-4">
          <p className="font-semibold">{member.fullName}</p>
          <p className="mt-1 text-xs text-slate-500">{member.memberId}</p>
        </td>
        <td className="px-5 py-4">{member.mobile}</td>
        <td className="px-5 py-4">
          ₹{Number(member.totalFees || 0).toLocaleString("en-IN")}
        </td>
        <td className="px-5 py-4">
          ₹{Number(member.paidFees || 0).toLocaleString("en-IN")}
        </td>
        <td className="px-5 py-4">
          <button
            onClick={onToggle}
            className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            {expanded ? "Hide Invoices" : "View Invoices"} ({payments.length})
          </button>
        </td>
      </tr>

      {expanded && (
        <tr>
          <td colSpan={5} className="bg-slate-50 p-4 sm:p-6">
            <h2 className="mb-3 font-bold">
              Payment History — {member.fullName}
            </h2>

            {payments.length === 0 ? (
              <p className="rounded-lg border bg-white p-4 text-sm text-slate-500">
                No payment receipts have been recorded for this member yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border bg-white">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Receipt No.</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Package</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {payments.map((payment) => (
                      <tr key={payment._id}>
                        <td className="px-4 py-3 font-medium">
                          {payment.receiptNumber}
                        </td>
                        <td className="px-4 py-3">
                          {dateFormat(payment.paymentDate)}
                        </td>
                        <td className="px-4 py-3">{payment.packageName}</td>
                        <td className="px-4 py-3 font-semibold">
                          ₹{Number(payment.amount).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <a
                            href={`/print-receipt/${encodeURIComponent(
                              payment.receiptNumber
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            Print Invoice
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
