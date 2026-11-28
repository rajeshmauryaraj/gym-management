

"use client";



// import { useCallback, useEffect, useMemo, useState } from "react";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";



type Member = {

  _id: string;

  memberId: string;

  fullName: string;

  mobile: string;

  packageName: string;

  packageDuration: number;

  totalFees: number;

  paidFees: number;

  joinDate: string;

  expiryDate: string;

  status: string;

};



type GymPackage = {
  _id: string;
  name: string;
  duration: number;
  fees: number;
  isActive: boolean;
};



type ApiResponse = {

  success?: boolean;

  members?: Member[];

  message?: string;

};



type PaymentResult = {

  success?: boolean;

  message?: string;

  receiptNumber?: string;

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



function FeesCollectionContent() {
  const searchParams = useSearchParams();
  const memberIdFromUrl = searchParams.get("memberId");


  const [members, setMembers] = useState<Member[]>([]);

  const [selectedId, setSelectedId] = useState("");

  const [search, setSearch] = useState("");

  const [amount, setAmount] = useState("");

  const [paymentNote, setPaymentNote] = useState("");

  const [packageName, setPackageName] = useState("Monthly");

  const [duration, setDuration] = useState("30");

  const [packageFee, setPackageFee] = useState("1000");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const [receiptNumber, setReceiptNumber] = useState("");

  const [availablePackages, setAvailablePackages] = useState<GymPackage[]>([]);

  const [packagesLoading, setPackagesLoading] = useState(true);



  const loadMembers = useCallback(async () => {

    try {

      setLoading(true);

      setError("");



      const response = await fetch("/api/members", {

        cache: "no-store",

      });

      const data = (await response.json()) as ApiResponse;



      if (!response.ok || !data.success || !Array.isArray(data.members)) {

        throw new Error(data.message || "Unable to load members.");

      }



      setMembers(data.members);

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to load members."

      );

    } finally {

      setLoading(false);

    }

  }, []);



  useEffect(() => {

    void loadMembers();

  }, [loadMembers]);

  // Load active membership packages from MongoDB.
  useEffect(() => {
    let cancelled = false;

    async function loadPackages() {
      try {
        const response = await fetch("/api/packages", { cache: "no-store" });
        const data = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.packages)) {
          throw new Error(data.message || "Unable to load packages.");
        }

        if (!cancelled) {
          setAvailablePackages(
            (data.packages as GymPackage[]).filter((pkg) => pkg.isActive)
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load packages.");
        }
      } finally {
        if (!cancelled) setPackagesLoading(false);
      }
    }

    void loadPackages();
    return () => {
      cancelled = true;
    };
  }, []);


  // Auto-select a member when navigating from Due Members.
  useEffect(() => {
    if (loading || packagesLoading || !memberIdFromUrl || members.length === 0) return;

    const member = members.find((item) => item._id === memberIdFromUrl);

    if (member && selectedId !== member._id) {
      selectMember(member._id);
    }
  }, [loading, packagesLoading, memberIdFromUrl, members, selectedId]);




  const selectedMember = members.find((member) => member._id === selectedId);



  const selectedPending = selectedMember

    ? Math.max(

        0,

        Number(selectedMember.totalFees || 0) -

          Number(selectedMember.paidFees || 0)

      )

    : 0;



  const isExpired = selectedMember

    ? new Date(selectedMember.expiryDate).getTime() < Date.now()

    : false;



  // Positive pending balance means this is a registration-fee collection.

  // No pending balance means the form can be used for renewal.

  const isRenewal = Boolean(selectedMember && selectedPending === 0);



  const filteredMembers = useMemo(() => {

    const query = search.trim().toLowerCase();



    return members.filter(

      (member) =>

        member.fullName?.toLowerCase().includes(query) ||

        member.memberId?.toLowerCase().includes(query) ||

        member.mobile?.includes(query)

    );

  }, [members, search]);



  function selectMember(id: string) {

    const member = members.find((item) => item._id === id);



    setSelectedId(id);

    setAmount("");

    setMessage("");

    setError("");

    setReceiptNumber("");



    if (!member) return;



    // Pending registration: use the original registered package.

    if (member.paidFees < member.totalFees) {

      setPackageName(member.packageName);

      setDuration(String(member.packageDuration));

      setPackageFee(String(member.totalFees));

    } else {

      // Fully paid member: use the first active package from MongoDB.

      const firstPackage = availablePackages.find((pkg) => pkg.name !== "Other");

      if (firstPackage) {
        setPackageName(firstPackage.name);
        setDuration(String(firstPackage.duration));
        setPackageFee(String(firstPackage.fees));
      } else {
        setPackageName("Other");
        setDuration("");
        setPackageFee("");
      }

    }

  }



  function changePackage(value: string) {

    if (value === "__other__") {
      setPackageName("Other");
      setDuration("");
      setPackageFee("");
    } else {
      const selectedPackage = availablePackages.find((pkg) => pkg.name === value);
      if (!selectedPackage) return;

      setPackageName(selectedPackage.name);
      setDuration(String(selectedPackage.duration));
      setPackageFee(String(selectedPackage.fees));
    }



    setAmount("");

    setError("");

    setReceiptNumber("");

  }



  async function collectPayment(event: React.FormEvent<HTMLFormElement>) {

    event.preventDefault();

    setError("");

    setMessage("");

    setReceiptNumber("");



    if (!selectedMember) {

      setError("Please select a member.");

      return;

    }



    const paymentAmount = Number(amount);

    const selectedDuration = Number(duration);

    const selectedFee = Number(packageFee);



    if (

      !Number.isFinite(paymentAmount) ||

      paymentAmount <= 0 ||

      !Number.isInteger(selectedDuration) ||

      selectedDuration < 1 ||

      !Number.isFinite(selectedFee) ||

      selectedFee <= 0

    ) {

      setError("Please enter a valid payment, package duration and package fee.");

      return;

    }



    if (!isRenewal && paymentAmount > selectedPending) {

      setError(`Payment cannot exceed pending balance of ${money(selectedPending)}.`);

      return;

    }



    if (isRenewal && paymentAmount > selectedFee) {

      setError(`Payment cannot exceed package fees of ${money(selectedFee)}.`);

      return;

    }



    try {

      setSaving(true);



      const response = await fetch("/api/payments", {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({

          memberMongoId: selectedMember._id,

          amount: paymentAmount,

          packageName,

          packageDuration: selectedDuration,

          packageFee: selectedFee,

          isRenewal,

          note: paymentNote,

        }),

      });



      const data = (await response.json()) as PaymentResult;



      if (!response.ok || !data.success) {

        throw new Error(data.message || "Payment could not be recorded.");

      }



      setMessage(

        `Payment of ${money(paymentAmount)} recorded for ${selectedMember.fullName}.`

      );

      setReceiptNumber(data.receiptNumber || "");

      setAmount("");

      setPaymentNote("");



      await loadMembers();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Payment could not be recorded."

      );

    } finally {

      setSaving(false);

    }

  }



  const totalFees = members.reduce(

    (sum, member) => sum + Number(member.totalFees || 0),

    0

  );



  const totalCollected = members.reduce(

    (sum, member) => sum + Number(member.paidFees || 0),

    0

  );



  const totalPending = members.reduce(

    (sum, member) =>

      sum +

      Math.max(

        0,

        Number(member.totalFees || 0) - Number(member.paidFees || 0)

      ),

    0

  );



  return (

    <div className="min-h-full space-y-6 bg-slate-100 p-4 sm:p-6 lg:p-8">

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <p className="mb-2 text-sm text-slate-500">

            Dashboard / Fees Collection

          </p>

          <h1 className="text-3xl font-extrabold text-slate-900">

            Fees Collection

          </h1>

          <p className="mt-2 text-slate-500">

            Collect pending fees, renew memberships and print receipts.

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



      {message && (

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">

          {message}

          {receiptNumber && (

            <div className="mt-3">

              <button

                type="button"

                onClick={() =>

                  window.open(

                    `/payment-receipt/${encodeURIComponent(receiptNumber)}`,

                    "_blank",

                    "noopener,noreferrer"

                  )

                }

                className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800"

              >

                Print Receipt: {receiptNumber}

              </button>

            </div>

          )}

        </div>

      )}



      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 shadow-sm">

          <p className="text-sm font-semibold text-slate-600">Total Fees</p>

          <p className="mt-3 text-3xl font-extrabold text-slate-900">

            {money(totalFees)}

          </p>

          <p className="mt-2 text-sm text-slate-500">Registered members</p>

        </div>



        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 shadow-sm">

          <p className="text-sm font-semibold text-slate-600">Total Collected</p>

          <p className="mt-3 text-3xl font-extrabold text-emerald-700">

            {money(totalCollected)}

          </p>

          <p className="mt-2 text-sm text-slate-500">

            Current member payment totals

          </p>

        </div>



        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5 shadow-sm">

          <p className="text-sm font-semibold text-slate-600">Total Pending</p>

          <p className="mt-3 text-3xl font-extrabold text-amber-700">

            {money(totalPending)}

          </p>

          <p className="mt-2 text-sm text-slate-500">Outstanding balance</p>

        </div>

      </div>



      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

        <h2 className="text-xl font-extrabold text-slate-900">

          Collect Member Payment

        </h2>

        <p className="mt-1 text-sm text-slate-500">

          Select a member to view dues or choose a renewal package.

        </p>



        <form onSubmit={collectPayment} className="mt-6 space-y-5">

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700">

                Select Member

              </label>

              <select

                value={selectedId}

                onChange={(event) => selectMember(event.target.value)}

                required

                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"

              >

                <option value="">Choose a member</option>

                {members.map((member) => (

                  <option key={member._id} value={member._id}>

                    {member.memberId} — {member.fullName} ({member.mobile})

                  </option>

                ))}

              </select>

            </div>



            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700">

                Payment Amount (₹)

              </label>

              <input

                type="number"

                min="0.01"

                step="0.01"

                value={amount}

                onChange={(event) => setAmount(event.target.value)}

                required

                disabled={!selectedMember}

                placeholder="Enter amount received"

                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"

              />

            </div>

          </div>



          {selectedMember && (

            <>

              <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">

                <div>

                  <p className="text-sm text-slate-500">Total Fees</p>

                  <p className="mt-1 font-bold text-slate-900">

                    {money(selectedMember.totalFees)}

                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-500">Already Paid</p>

                  <p className="mt-1 font-bold text-emerald-700">

                    {money(selectedMember.paidFees)}

                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-500">

                    {isRenewal ? "Renewal Package" : "Remaining Balance"}

                  </p>

                  <p className="mt-1 font-bold text-amber-700">

                    {isRenewal ? "Select package below" : money(selectedPending)}

                  </p>

                </div>

              </div>



              <div className="rounded-xl border border-slate-200 p-4">

                <p className="font-bold text-slate-800">

                  {isRenewal ? "Membership Renewal" : "Registration Fee Payment"}

                </p>

                <p className="mt-1 text-sm text-slate-500">

                  Join date: {dateText(selectedMember.joinDate)} · Current expiry:{" "}

                  {dateText(selectedMember.expiryDate)}

                </p>



                {!isRenewal ? (

                  <p className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">

                    Original package: {selectedMember.packageName},{" "}

                    {selectedMember.packageDuration} days. Expiry is calculated

                    from the original registration date, not the payment date.

                  </p>

                ) : (

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">

                    <div>

                      <label className="mb-2 block text-sm font-semibold text-slate-700">

                        Renewal Package

                      </label>

                      <select

                        value={
                          packageName === "Other" &&
                          !availablePackages.some((pkg) => pkg.name === "Other")
                            ? "__other__"
                            : packageName
                        }

                        onChange={(event) => changePackage(event.target.value)}

                        disabled={packagesLoading}

                        className="w-full rounded-xl border border-slate-200 px-4 py-3 disabled:bg-slate-100"

                      >

                        <option value="" disabled>
                          {packagesLoading ? "Loading packages..." : "Select package"}
                        </option>

                        {availablePackages.map((pkg) => (
                          <option key={pkg._id} value={pkg.name}>
                            {pkg.name} ({pkg.duration} Days)
                          </option>
                        ))}

                        {!availablePackages.some((pkg) => pkg.name === "Other") && (
                          <option value="__other__">Other Package</option>
                        )}

                      </select>

                    </div>



                    <div>

                      <label className="mb-2 block text-sm font-semibold text-slate-700">

                        Duration (Days)

                      </label>

                      <input

                        type="number"

                        min="1"

                        step="1"

                        value={duration}

                        onChange={(event) => setDuration(event.target.value)}

                        readOnly={packageName !== "Other"}

                        required

                        className="w-full rounded-xl border border-slate-200 px-4 py-3 read-only:bg-slate-50"

                      />

                    </div>



                    <div>

                      <label className="mb-2 block text-sm font-semibold text-slate-700">

                        Package Fees (₹)

                      </label>

                      <input

                        type="number"

                        min="0.01"

                        step="0.01"

                        value={packageFee}

                        onChange={(event) => setPackageFee(event.target.value)}

                        readOnly={packageName !== "Other"}

                        required

                        className="w-full rounded-xl border border-slate-200 px-4 py-3 read-only:bg-slate-50"

                      />

                    </div>

                  </div>

                )}

              </div>

            </>

          )}



          <div>

            <label className="mb-2 block text-sm font-semibold text-slate-700">

              Payment Note (Optional)

            </label>

            <input

              type="text"

              value={paymentNote}

              onChange={(event) => setPaymentNote(event.target.value)}

              maxLength={250}

              placeholder="e.g. Membership fee or renewal"

              className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"

            />

          </div>



          <button

            type="submit"

            disabled={saving || loading || !selectedMember}

            className="rounded-xl bg-emerald-600 px-6 py-3 font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"

          >

            {saving ? "Recording Payment..." : "✓ Record Payment"}

          </button>

        </form>

      </section>



      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5 sm:p-6">

          <h2 className="text-xl font-extrabold text-slate-900">

            Member Fee Summary

          </h2>

          <input

            type="search"

            value={search}

            onChange={(event) => setSearch(event.target.value)}

            placeholder="Search by member name, mobile or ID..."

            className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 sm:max-w-md"

          />

        </div>



        <div className="overflow-x-auto">

          <table className="w-full min-w-[800px] text-left text-sm">

            <thead className="bg-slate-50 text-slate-500">

              <tr>

                <th className="px-5 py-4">Member</th>

                <th className="px-5 py-4">Package</th>

                <th className="px-5 py-4">Total Fees</th>

                <th className="px-5 py-4">Paid</th>

                <th className="px-5 py-4">Pending</th>

                <th className="px-5 py-4">Expiry</th>

                <th className="px-5 py-4">Action</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {!loading &&

                filteredMembers.map((member) => {

                  const pending = Math.max(

                    0,

                    Number(member.totalFees || 0) - Number(member.paidFees || 0)

                  );



                  return (

                    <tr key={member._id} className="hover:bg-slate-50">

                      <td className="px-5 py-4">

                        <p className="font-bold text-slate-900">

                          {member.fullName}

                        </p>

                        <p className="mt-1 text-xs text-slate-500">

                          {member.memberId} · {member.mobile}

                        </p>

                      </td>

                      <td className="px-5 py-4">

                        {member.packageName} ({member.packageDuration} days)

                      </td>

                      <td className="px-5 py-4">{money(member.totalFees)}</td>

                      <td className="px-5 py-4 font-semibold text-emerald-700">

                        {money(member.paidFees)}

                      </td>

                      <td className="px-5 py-4 font-semibold text-amber-700">

                        {money(pending)}

                      </td>

                      <td className="whitespace-nowrap px-5 py-4">

                        {dateText(member.expiryDate)}

                      </td>

                      <td className="px-5 py-4">

                        <button

                          type="button"

                          onClick={() => {

                            selectMember(member._id);

                            window.scrollTo({ top: 0, behavior: "smooth" });

                          }}

                          className="whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 font-semibold text-blue-700 hover:bg-blue-100"

                        >

                          {pending > 0 ? "Collect Fee" : "Renew"}

                        </button>

                      </td>

                    </tr>

                  );

                })}



              {!loading && filteredMembers.length === 0 && (

                <tr>

                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">

                    No members found.

                  </td>

                </tr>

              )}



              {loading && (

                <tr>

                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">

                    Loading fee records...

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

export default function FeesCollectionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          Loading Fees Collection...
        </div>
      }
    >
      <FeesCollectionContent />
    </Suspense>
  );
}
