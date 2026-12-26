

"use client";



import { FormEvent, useEffect, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";



const initialForm = {

   fullName: "",

   mobile: "",

   email: "",

   gender: "Male",

   dateOfBirth: "",

   address: "",

   packageName: "",

   packageDuration: "30",

   totalFees: "0",

   paidFees: "0",

   joinDate: new Date().toLocaleDateString("en-CA"),

   notes: "",

};



type GymPackage = {
  _id: string;
  name: string;
  duration: number;
  fees: number;
  isActive: boolean;
};

export default function AddMemberPage() {

   const router = useRouter();
   const [form, setForm] = useState(initialForm);
   const [editId, setEditId] = useState("");
   const [memberLoading, setMemberLoading] = useState(false);
  const [packages, setPackages] = useState<GymPackage[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadPackages() {
      try {
        const response = await fetch("/api/packages", { cache: "no-store" });
      //   const data = await response.json();
      const responseText = await response.text();

let data;

try {
  data = responseText ? JSON.parse(responseText) : {};
} catch {
  throw new Error("Server returned an invalid response. Please check the Update API.");
}

if (!response.ok || !data.success) {
  throw new Error(data.message || "Unable to update member.");
}

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load packages.");
        }

        const activePackages: GymPackage[] = data.packages.filter(
          (pkg: GymPackage) => pkg.isActive
        );
        if (cancelled) return;

        setPackages(activePackages);

        // In edit mode, keep the member's existing package and fees.
        const isEditing = new URLSearchParams(window.location.search).has("edit");
        if (isEditing) return;

        setForm((prev) => {
          if (
            prev.packageName === "Other" &&
            !activePackages.some((pkg) => pkg.name === "Other")
          ) return prev;

          const selected = activePackages.find((pkg) => pkg.name === prev.packageName);
          if (selected) return prev;

          const first = activePackages[0];
          if (!first) {
            return { ...prev, packageName: "", packageDuration: "30", totalFees: "0" };
          }
          return {
            ...prev,
            packageName: first.name,
            packageDuration: String(first.duration),
            totalFees: String(first.fees),
          };
        });
      } catch (err) {
        if (!cancelled) {
          setError(true);
          setMessage(err instanceof Error ? err.message : "Unable to load packages.");
        }
      } finally {
        if (!cancelled) setPackagesLoading(false);
      }
    }

    void loadPackages();
    return () => { cancelled = true; };
  }, []);

   const [loading, setLoading] = useState(false);

   const [message, setMessage] = useState("");

   const [error, setError] = useState(false);

   const [registeredMember, setRegisteredMember] = useState("");

   // Read the selected member ID from /add-member?edit=MEMBER_ID.
   useEffect(() => {
      const id = new URLSearchParams(window.location.search).get("edit");
      if (id) setEditId(id);
   }, []);

   // Load the selected member after the package list has finished loading.
   useEffect(() => {
      if (!editId || packagesLoading) return;

      let cancelled = false;

      async function loadMember() {
         try {
            setMemberLoading(true);
            setError(false);
            setMessage("");

            const response = await fetch("/api/members", {
               method: "GET",
               cache: "no-store",
            });
            const data = await response.json();

            if (!response.ok || !data.success || !Array.isArray(data.members)) {
               throw new Error(data.message || "Unable to load member details.");
            }

            const member = data.members.find(
               (item: { _id?: string }) => String(item._id) === editId
            );

            if (!member) {
               throw new Error("Member not found. Please return to Members List and try again.");
            }

            const toInputDate = (value?: string | Date | null) => {
               if (!value) return "";
               const date = new Date(value);
               if (Number.isNaN(date.getTime())) return "";
               return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
            };

            if (cancelled) return;

            setForm({
               fullName: member.fullName || "",
               mobile: member.mobile || "",
               email: member.email || "",
               gender: member.gender || "Male",
               dateOfBirth: toInputDate(member.dateOfBirth),
               address: member.address || "",
               packageName: member.packageName || "",
               packageDuration: String(member.packageDuration ?? 30),
               totalFees: String(member.totalFees ?? 0),
               paidFees: String(member.paidFees ?? 0),
               joinDate: toInputDate(member.joinDate),
               notes: member.notes || "",
            });
         } catch (err) {
            if (!cancelled) {
               setError(true);
               setMessage(err instanceof Error ? err.message : "Unable to load member.");
            }
         } finally {
            if (!cancelled) setMemberLoading(false);
         }
      }

      void loadMember();
      return () => { cancelled = true; };
   }, [editId, packagesLoading]);

   function update(field: string, value: string) {

      setForm((prev) => ({ ...prev, [field]: value }));

   }



   function changePackage(value: string) {
      if (value === "__other__") {
         setForm((prev) => ({
            ...prev,
            packageName: "Other",
            packageDuration: "30",
            totalFees: "0",
         }));
         return;
      }

      const selected = packages.find((pkg) => pkg.name === value);
      if (!selected) return;

      setForm((prev) => ({
         ...prev,
         packageName: selected.name,
         packageDuration: String(selected.duration),
         totalFees: String(selected.fees),
      }));
   }

   async function handleSubmit(e: FormEvent<HTMLFormElement>) {

      e.preventDefault();

      setLoading(true);

      setMessage("");

      setRegisteredMember("");



      try {

         const response = await fetch("/api/members", {
            method: editId ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
               ...form,
               ...(editId ? { memberMongoId: editId } : {}),
            }),
         });



         const data = await response.json();



         if (!response.ok || !data.success) {

            throw new Error(data.message || "Registration failed.");

         }



         setError(false);

         if (editId) {
            router.push("/members");
            router.refresh();
            return;
         }

         setMessage(data.message);

         setRegisteredMember(data.member.memberId);

         setForm({
            ...initialForm,
            joinDate: new Date().toLocaleDateString("en-CA"),
         });

      } catch (err) {

         setError(true);

         setMessage(

            err instanceof Error ? err.message : "Something went wrong."

         );

      } finally {

         setLoading(false);

      }

   }



   const inputClass =

      "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";



   const labelClass = "text-sm font-semibold text-slate-700";



   return (

      <main className="min-h-screen bg-slate-100 p-4 sm:p-6 lg:p-8">

         <div className="mx-auto max-w-6xl">

            <div className="mb-7 flex flex-wrap items-center justify-between gap-4">

               <div>

                  <div className="mb-2 text-sm text-slate-500">

                     <Link href="/" className="hover:text-blue-600">

                        Dashboard

                     </Link>

                     <span className="mx-2">/</span>

                     <span>{editId ? "Edit Member" : "Add Member"}</span>

                  </div>



                  <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">

                     Add New Member

                  </h1>

                  <p className="mt-2 text-sm text-slate-500">

                     Register a gym member and assign a membership package.

                  </p>

               </div>



               <Link

                  href="/"

                  className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"

               >

                  ← Dashboard

               </Link>

            </div>



            {message && (

               <div

                  role="status"

                  className={`mb-6 rounded-xl border p-4 text-sm font-medium ${

                     error

                        ? "border-red-200 bg-red-50 text-red-700"

                        : "border-emerald-200 bg-emerald-50 text-emerald-700"

                  }`}

               >

                  {message}

                  {registeredMember && (

                     <div className="mt-2 font-bold">

                        Member ID: {registeredMember}

                     </div>

                  )}

               </div>

            )}



            {memberLoading && (
               <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm font-medium text-blue-700">
                  Loading member details...
               </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">

               <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                  <div className="mb-6 flex items-center gap-3">

                     <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-xl">

                        👤

                     </div>

                     <div>

                        <h2 className="text-lg font-bold text-slate-900">

                           Personal Information

                        </h2>

                        <p className="text-sm text-slate-500">

                           Enter the member&apos;s basic details.

                        </p>

                     </div>

                  </div>



                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                     <div>

                        <label className={labelClass}>Full Name *</label>

                        <input

                           className={inputClass}

                           placeholder="Enter full name"

                           value={form.fullName}

                           onChange={(e) => update("fullName", e.target.value)}

                           required

                        />

                     </div>



                     <div>

                        <label className={labelClass}>Mobile Number *</label>

                        <input

                           className={inputClass}

                           type="tel"

                           inputMode="numeric"

                           maxLength={10}

                           pattern="[0-9]{10}"

                           placeholder="10-digit mobile number"

                           value={form.mobile}

                           onChange={(e) => update("mobile", e.target.value)}

                           required

                        />

                     </div>



                     <div>

                        <label className={labelClass}>Email Address</label>

                        <input

                           className={inputClass}

                           type="email"

                           placeholder="member@example.com"

                           value={form.email}

                           onChange={(e) => update("email", e.target.value)}

                        />

                     </div>



                     <div>

                        <label className={labelClass}>Gender *</label>

                        <select

                           className={inputClass}

                           value={form.gender}

                           onChange={(e) => update("gender", e.target.value)}

                           required

                        >

                           <option>Male</option>

                           <option>Female</option>

                           <option>Other</option>

                        </select>

                     </div>



                     <div>

                        <label className={labelClass}>Date of Birth</label>

                        <input

                           className={inputClass}

                           type="date"

                           value={form.dateOfBirth}

                           onChange={(e) => update("dateOfBirth", e.target.value)}

                        />

                     </div>



                     <div>

                        <label className={labelClass}>Joining Date *</label>

                        <input

                           className={inputClass}

                           type="date"

                           value={form.joinDate}

                           onChange={(e) => update("joinDate", e.target.value)}

                           required

                        />

                     </div>



                     <div className="sm:col-span-2 lg:col-span-3">

                        <label className={labelClass}>Full Address</label>

                        <textarea

                           className={inputClass}

                           rows={2}

                           placeholder="Enter member address"

                           value={form.address}

                           onChange={(e) => update("address", e.target.value)}

                        />

                     </div>

                  </div>

               </section>



               <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                  <div className="mb-6 flex items-center gap-3">

                     <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-xl">

                        💳

                     </div>

                     <div>

                        <h2 className="text-lg font-bold text-slate-900">

                           Membership & Fees

                        </h2>

                        <p className="text-sm text-slate-500">

                           Select a package and enter payment details.

                        </p>

                     </div>

                  </div>



                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

                     <div>

                        <label className={labelClass}>Membership Package *</label>

                        <select
                  className={inputClass}
                  value={
                    form.packageName === "Other" &&
                    !packages.some((pkg) => pkg.name === "Other")
                      ? "__other__"
                      : form.packageName
                  }
                  onChange={(e) => changePackage(e.target.value)}
                  required
                  disabled={packagesLoading}
                >
                  <option value="" disabled>
                    {packagesLoading ? "Loading packages..." : "Select package"}
                  </option>
                  {packages.map((pkg) => (
                    <option key={pkg._id} value={pkg.name}>
                      {pkg.name} ({pkg.duration} Days)
                    </option>
                  ))}
                  {form.packageName &&
                    form.packageName !== "Other" &&
                    !packages.some((pkg) => pkg.name === form.packageName) && (
                      <option value={form.packageName}>
                        {form.packageName} (Current package)
                      </option>
                    )}
                  {!packages.some((pkg) => pkg.name === "Other") && (
                    <option value="__other__">Other Package</option>
                  )}
                </select>

                     </div>



                     <div>

                        <label className={labelClass}>Duration (Days) *</label>

                        <input

                           className={inputClass}

                           type="number"

                           min="1"

                           value={form.packageDuration}

                           onChange={(e) => update("packageDuration", e.target.value)}

                           required

                        />

                     </div>



                     <div>

                        <label className={labelClass}>Total Package Fees (₹) *</label>

                        <input

                           className={inputClass}

                           type="number"

                           min="0"

                           value={form.totalFees}

                           onChange={(e) => update("totalFees", e.target.value)}

                           required

                        />

                     </div>



                     <div>

                        <label className={labelClass}>Fees Paid (₹) *</label>

                        <input

                           className={inputClass}

                           type="number"

                           min="0"

                           max={form.totalFees}

                           value={form.paidFees}

                           onChange={(e) => update("paidFees", e.target.value)}

                           required

                        />

                     </div>



                     <div>

                        <label className={labelClass}>Pending Fees (₹)</label>

                        <div className="mt-2 flex min-h-12 items-center rounded-xl border border-amber-200 bg-amber-50 px-4 font-bold text-amber-700">

                           ₹

                           {Math.max(

                              0,

                              (Number(form.totalFees) || 0) -

                                 (Number(form.paidFees) || 0)

                           ).toLocaleString("en-IN")}

                        </div>

                     </div>



                     <div>

                        <label className={labelClass}>Membership Expiry</label>

                        <div className="mt-2 flex min-h-12 items-center rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700">

                           {(() => {

                              const date = new Date(`${form.joinDate}T00:00:00`);

                              date.setDate(

                                 date.getDate() + (Number(form.packageDuration) || 0)

                              );

                              return Number.isNaN(date.getTime())

                                 ? "Select joining date"

                                 : date.toLocaleDateString("en-IN");

                           })()}

                        </div>

                     </div>



                     <div className="sm:col-span-2 lg:col-span-3">

                        <label className={labelClass}>Notes</label>

                        <textarea

                           className={inputClass}

                           rows={2}

                           placeholder="Optional notes about this member"

                           value={form.notes}

                           onChange={(e) => update("notes", e.target.value)}

                        />

                     </div>

                  </div>

               </section>



              <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">

  {/* Reset button - Only Add Mode */}
  {!editId && (
    <button
      type="button"
      onClick={() => {
        setForm({
          ...initialForm,
          joinDate: new Date().toLocaleDateString("en-CA"),
        });
        setMessage("");
        setRegisteredMember("");
      }}
      className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
    >
      Reset Form
    </button>
  )}

  {/* Submit Button */}
  <button
    type="submit"
    disabled={loading}
    className="rounded-xl bg-[#10b981] px-7 py-3 font-bold text-white shadow-sm transition hover:bg-[#3478f6] disabled:cursor-not-allowed disabled:opacity-60"
  >
    {loading
      ? editId
        ? "Updating..."
        : "Registering..."
      : editId
        ? "Update Member"
        : "+ Register Member"}
  </button>

</div>

            </form>

         </div>

      </main>

   );

}