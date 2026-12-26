
"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Payment = {
  receiptNumber: string;
  memberName: string;
  memberId: string;
  mobile: string;
  amount: number;
  packageName: string;
  packageDuration: number;
  paymentDate: string;
  previousExpiryDate: string;
  newExpiryDate: string;
  note?: string;
};

const GYM = {
  name: "BODY GARAGE GYM",
  address: "Bhurarani, Rudrapur, U.S. Nagar, Uttarakhand, India, 263153",
  mobile: "+91-9045058950",
};

function dateFormat(value: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function amountInWords(amount: number) {
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven",
    "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen",
    "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty",
    "Seventy", "Eighty", "Ninety",
  ];

  function underThousand(n: number): string {
    let result = "";
    if (n >= 100) {
      result += ones[Math.floor(n / 100)] + " Hundred ";
      n %= 100;
    }
    if (n >= 20) {
      result += tens[Math.floor(n / 10)] + " ";
      n %= 10;
    }
    if (n > 0) result += ones[n] + " ";
    return result.trim();
  }

  if (!Number.isFinite(amount) || amount < 0) return "—";

  let n = Math.floor(amount);
  const paise = Math.round((amount - n) * 100);
  if (n === 0 && paise === 0) return "Zero Rupees Only";

  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore) parts.push(underThousand(crore) + " Crore");
  if (lakh) parts.push(underThousand(lakh) + " Lakh");
  if (thousand) parts.push(underThousand(thousand) + " Thousand");
  if (n) parts.push(underThousand(n));

  let result = parts.join(" ") + " Rupees";
  if (paise) result += " and " + underThousand(paise) + " Paise";
  return result + " Only";
}

export default function PrintReceiptPage() {
  const params = useParams<{ receiptNumber: string }>();
  const receiptNumber = decodeURIComponent(params.receiptNumber);

  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReceipt() {
      try {
        const response = await fetch(
          `/api/payments/${encodeURIComponent(receiptNumber)}`,
          { cache: "no-store" }
        );
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Receipt not found.");
        }

        setPayment(data.payment);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load receipt.");
      } finally {
        setLoading(false);
      }
    }

    loadReceipt();
  }, [receiptNumber]);

  if (loading) {
    return <main className="p-8 text-center">Loading receipt...</main>;
  }

  if (error || !payment) {
    return (
      <main className="p-8 text-center">
        <p className="text-red-600">{error || "Receipt not found."}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="no-print mx-auto mb-5 flex max-w-3xl justify-between gap-3">
        <a
          href="/print-receipt"
          className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold"
        >
          ← Back to receipts
        </a>
        <button
          onClick={() => window.print()}
          className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Print Receipt
        </button>
      </div>

      <article className="receipt mx-auto max-w-3xl border-2 border-slate-800 bg-white p-5 text-slate-900 sm:p-8">
    <header className="border-b-2 border-slate-800 pb-4">

  {/* Logo + Gym Details */}
  <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">

    {/* Left Logo */}
    <div className="flex items-center justify-center">
      <Image
        src="/images/logo.webp"
        alt="Body Garage Gym"
        width={90}
        height={90}
        priority
        className="h-auto w-full max-w-[90px] object-contain"
      />
    </div>

    {/* Right Content */}
    <div className="text-left">
      <h1 className="text-2xl font-black tracking-wide sm:text-3xl">
        {GYM.name}
      </h1>

      <p className="mt-2 text-xs leading-relaxed sm:text-sm">
       <strong>Address :</strong> {GYM.address}
      </p>
      <p className="mt-2 text-xs leading-relaxed sm:text-sm">
       <strong>Mob No. :</strong> {GYM.mobile}
      </p>
    </div>
  </div>

  {/* Centered Receipt Title */}
  <div className="mt-3 flex w-full justify-center">
    <h2 className="inline-block border-b-2 border-slate-900 px-2 pb-1 text-lg font-bold sm:text-xl">
      PAYMENT RECEIPT
    </h2>
  </div>

</header>

        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
          <p>
            <strong>Receipt No.:</strong> {payment.receiptNumber}
          </p>
          <p>
            <strong>Date:</strong> {dateFormat(payment.paymentDate)}
          </p>
        </div>

        <div className="mt-6 space-y-5">
          {[
            ["Member ID", payment.memberId],
            ["Mobile No.", payment.mobile],
            ["Name of Member", payment.memberName],
            [
              "Amount Paid",
              `₹${Number(payment.amount).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
              })}`,
            ],
            ["Rupees in Words", amountInWords(Number(payment.amount))],
            ["Mode of Payment", "Not recorded"],
            [
              "Package / Validity",
              `${payment.packageName} / ${payment.packageDuration} days`,
            ],
            [
              "Previous Expiry",
              dateFormat(payment.previousExpiryDate),
            ],
            ["New Expiry", dateFormat(payment.newExpiryDate)],
            ["Remarks", payment.note?.trim() || "—"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[135px_12px_minmax(0,1fr)] gap-2 text-sm sm:grid-cols-[175px_15px_minmax(0,1fr)]"
            >
              <strong>{label}</strong>
              <span>:</span>
              <span className="min-h-6 border-b border-dotted border-slate-500 pb-1 font-medium">
                {value}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-2 items-end gap-8 text-center text-sm">
          <div className="border-t border-slate-700 pt-2">
            Member Signature
          </div>
          <div className="border-t border-slate-700 pt-2">
            Authorised Signature
          </div>
        </div>

        <p className="mt-8 border border-slate-700 p-2 text-center text-xs font-bold uppercase">
          Please retain this receipt for your records.
        </p>
      </article>

     
<style jsx global>{`
  @media print {
    @page {
      size: A4 portrait;
      margin: 12mm;
    }

    /* Hide website header and footer */
    body:has(.receipt) header.sticky,
  body:has(.receipt) footer.w-full,
  .aside.fixed ,
    nav,
    .no-print {
      display: none !important;
    }

    body {
      background: #fff !important;
      margin: 0 !important;
      padding: 0 !important;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }

    /* Keep receipt design unchanged */
    .receipt {
      width: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      padding: 20px !important;
      border: 2px solid #1e293b !important;
      box-shadow: none !important;
      break-inside: avoid;
    }

    main {
      min-height: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      background: #fff !important;
    }
  }

  /* Hide website layout header and footer on receipt screen */
//   body:has(.receipt) header.sticky,
//   body:has(.receipt) footer.w-full {
//     display: none;
//   }
`}</style>

    </main>
  );
}
