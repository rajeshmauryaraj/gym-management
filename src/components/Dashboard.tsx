

"use client";



import { useCallback, useEffect, useMemo, useState } from "react";

import { useRouter } from "next/navigation";



type Member = {

  _id?: string;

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

};



type ApiResponse = {

  success?: boolean;

  members?: Member[];

  message?: string;

};



type ChartItem = {

  day: string;

  members: number;

  fees: number;

};



const currency = (amount: number) =>

  new Intl.NumberFormat("en-IN", {

    style: "currency",

    currency: "INR",

    maximumFractionDigits: 0,

  }).format(amount);



const formatDate = (value: string) => {

  if (!value) return "—";



  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";



  return date.toLocaleDateString("en-IN", {

    day: "2-digit",

    month: "short",

    year: "numeric",

  });

};



const startOfDay = (date: Date) => {

  const result = new Date(date);

  result.setHours(0, 0, 0, 0);

  return result;

};







const sameDay = (first: Date, second: Date) =>

  first.getFullYear() === second.getFullYear() &&

  first.getMonth() === second.getMonth() &&

  first.getDate() === second.getDate();



function StatCard({

  title,

  value,

  subtitle,

  icon,

  color,

  bg,

  onClick,

}: {

  title: string;

  value: string;

  subtitle: string;

  icon: string;

  color: string;

  bg: string;

  onClick?: () => void;

}) {

  return (

    <button

      type="button"

      onClick={onClick}

      className="w-full rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"

      style={{ backgroundColor: bg, borderColor: `${color}25` }}

    >

      <div className="flex items-center gap-3">

        <div

          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white"

          style={{ backgroundColor: color }}

        >

          {icon}

        </div>

        <h3 className="text-sm font-semibold text-slate-800 sm:text-base">

          {title}

        </h3>

      </div>



      <p className="mt-5 text-3xl font-extrabold text-slate-900">{value}</p>

      <p className="mt-2 text-sm text-slate-500">{subtitle}</p>

    </button>

  );

}



export default function Dashboard() {

  const router = useRouter();



  const [members, setMembers] = useState<Member[]>([]);
  const [dueMembersCount, setDueMembersCount] = useState(0);
  const [totalFeesDue, setTotalFeesDue] = useState(0);
  const [totalFeesCollected, setTotalFeesCollected] = useState(0);

  const [period, setPeriod] = useState("This Month");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");



  const loadMembers = useCallback(async () => {

    try {

      setLoading(true);

      setError("");



      const response = await fetch("/api/members", {

        method: "GET",

        cache: "no-store",

      });



      const data = (await response.json()) as ApiResponse | Member[];



      if (!response.ok) {

        throw new Error(

          !Array.isArray(data) && data.message

            ? data.message

            : "Unable to load members."

        );

      }



      const list = Array.isArray(data) ? data : data.members;



      if (!list) {

        throw new Error(

          "Members data was not returned by the API. Please check its GET response."

        );

      }



      setMembers(list);

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Something went wrong."

      );

    } finally {

      setLoading(false);

    }

  }, []);



  const loadDueMembers = useCallback(async () => {
    try {
      const response = await fetch("/api/due-members", {
        method: "GET",
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || !data.success || !Array.isArray(data.members)) {
        throw new Error(data.message || "Unable to load due members.");
      }
      setDueMembersCount(data.members.length);
      setTotalFeesDue(
        data.members.reduce(
          (sum: number, member: { pendingFees?: number | string }) =>
            sum + Math.max(0, Number(member.pendingFees || 0)),
          0
        )
      );
    } catch (error) {
      console.error("Dashboard due members error:", error);
    }
  }, []);

  useEffect(() => {

    void loadMembers();

  }, [loadMembers]);

  useEffect(() => {
    void loadDueMembers();
  }, [loadDueMembers]);

  const loadTotalPayments = useCallback(async () => {
    try {
      const response = await fetch("/api/reports", {
        method: "GET",
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load total payments.");
      }
      setTotalFeesCollected(Number(data.summary?.totalCollected || 0));
    } catch (error) {
      console.error("Dashboard total payments error:", error);
    }
  }, []);

  useEffect(() => {
    void loadTotalPayments();
  }, [loadTotalPayments]);



  const today = startOfDay(new Date());



  const totalMembers = members.length;



  const registeredToday = members.filter((member) =>

    sameDay(new Date(member.joinDate), today)

  ).length;

const activeMembers = members.filter(

    (member) =>

      member.status === "Active" &&

      new Date(member.expiryDate) >= today

  ).length;



  const chartData = useMemo(() => {

    const now = new Date();

    const result: ChartItem[] = [];



    let start: Date;

    let end: Date;



    if (period === "This Week") {

      start = startOfDay(now);

      start.setDate(start.getDate() - 6);

      end = startOfDay(now);

    } else if (period === "Last Month") {

      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      end = new Date(now.getFullYear(), now.getMonth(), 0);

    } else {

      start = new Date(now.getFullYear(), now.getMonth(), 1);

      end = startOfDay(now);

    }



    const totalDays =

      Math.floor((startOfDay(end).getTime() - startOfDay(start).getTime()) /

        86400000) + 1;



    const bucketCount = Math.min(totalDays, 10);

    const bucketSize = Math.ceil(totalDays / bucketCount);



    for (let i = 0; i < bucketCount; i++) {

      const bucketStart = new Date(start);

      bucketStart.setDate(start.getDate() + i * bucketSize);



      const bucketEnd = new Date(bucketStart);

      bucketEnd.setDate(bucketEnd.getDate() + bucketSize);



      const bucketMembers = members.filter((member) => {

        const date = startOfDay(new Date(member.joinDate));

        return date >= bucketStart && date < bucketEnd && date <= end;

      });



      const bucketFees = members.reduce((sum, member) => {

        const date = startOfDay(new Date(member.joinDate));



        if (date >= bucketStart && date < bucketEnd && date <= end) {

          return sum + Number(member.paidFees || 0);

        }



        return sum;

      }, 0);



      result.push({

        day: bucketStart.toLocaleDateString("en-IN", {

          day: "2-digit",

          month: "short",

        }),

        members: bucketMembers.length,

        fees: bucketFees,

      });

    }



    return result;

  }, [members, period]);



  const maxMembers = Math.max(

    1,

    ...chartData.map((item) => item.members)

  );



  const maxFees = Math.max(

    1,

    ...chartData.map((item) => item.fees)

  );



  const packageDistribution = useMemo(() => {

    const grouped = new Map<string, number>();



    members.forEach((member) => {

      const name = member.packageName || "Other";

      grouped.set(name, (grouped.get(name) || 0) + 1);

    });



    const colors = ["#3478f6", "#10b981", "#fbbf24", "#8b5cf6", "#f97316"];



    return Array.from(grouped.entries()).map(([name, count], index) => ({

      name,

      count,

      color: colors[index % colors.length],

    }));

  }, [members]);



  const packageGradient = useMemo(() => {

    if (!totalMembers) return "#e2e8f0 0% 100%";



    let position = 0;



    return packageDistribution

      .map((item) => {

        const start = position;

        position += (item.count / totalMembers) * 100;

        return `${item.color} ${start}% ${position}%`;

      })

      .join(", ");

  }, [packageDistribution, totalMembers]);



  const recentMembers = useMemo(

    () =>

      [...members]

        .sort(

          (a, b) =>

            new Date(b.joinDate).getTime() -

            new Date(a.joinDate).getTime()

        )

        .slice(0, 5),

    [members]

  );



  const upcomingExpiry = useMemo(

    () =>

      [...members]

        .filter((member) => {

          const expiry = startOfDay(new Date(member.expiryDate));

          const daysLeft =

            (expiry.getTime() - today.getTime()) / 86400000;



          return daysLeft >= 0 && daysLeft <= 7;

        })

        .sort(

          (a, b) =>

            new Date(a.expiryDate).getTime() -

            new Date(b.expiryDate).getTime()

        )

        .slice(0, 5),

    [members, today.getTime()]

  );



  const stats = [

    {

      title: "Total Registered Members",

      value: totalMembers.toLocaleString("en-IN"),

      subtitle: `${activeMembers} currently active`,

      icon: "♟",

      color: "#3478f6",

      bg: "#eff6ff",

      path: "/members",

    },

    {

      title: "Registered Today",

      value: registeredToday.toLocaleString("en-IN"),

      subtitle: "New registrations today",

      icon: "♙",

      color: "#10b981",

      bg: "#ecfdf5",

      path: "/members",

    },

    {

  title: "Total Fees Due Members",

  value: dueMembersCount.toLocaleString("en-IN"),

  subtitle: `${currency(totalFeesDue)} outstanding`,

  icon: "₹",

  color: "#8b5cf6",

  bg: "#f5f3ff",

  path: "/due-members",

},

    {

      title: "Total Fees Collected",

      value: currency(totalFeesCollected),

      subtitle: "Total payments recorded",

      icon: "₹",

      color: "#ff6b00",

      bg: "#fff7ed",

      path: "/fees",

    },

  ];



  return (

    <div className="min-h-full space-y-6 bg-slate-100 p-4 sm:p-6 lg:p-8">

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">

            Dashboard

          </h1>

          <p className="mt-2 text-slate-500">

            Welcome back! Here is your gym overview.

          </p>

        </div>



        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3">

          <p className="font-bold text-slate-900">

            ▦{" "}

            {new Date().toLocaleDateString("en-IN", {

              day: "2-digit",

              month: "short",

              year: "numeric",

            })}

          </p>

          <p className="pl-6 text-sm text-slate-500">

            {new Date().toLocaleDateString("en-IN", {

              weekday: "long",

            })}

          </p>

        </div>

      </div>



      {error && (

        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">

          <p>{error}</p>

          <button

            type="button"

            onClick={() => void loadMembers()}

            className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white"

          >

            Retry

          </button>

        </div>

      )}



      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {stats.map((stat) => (

          <StatCard

            key={stat.title}

            {...stat}

            onClick={() => router.push(stat.path)}

            subtitle={loading ? "Loading..." : stat.subtitle}

          />

        ))}

      </div>



      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <h2 className="text-xl font-extrabold text-slate-900">

              Membership Overview

            </h2>



            <select

              value={period}

              onChange={(event) => setPeriod(event.target.value)}

              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"

            >

              <option>This Month</option>

              <option>Last Month</option>

              <option>This Week</option>

            </select>

          </div>



          <div className="mt-5 flex flex-wrap gap-5 text-sm text-slate-500">

            <span className="flex items-center gap-2">

              <span className="h-3 w-3 rounded-full bg-blue-500" />

              New Members

            </span>

            <span className="flex items-center gap-2">

              <span className="h-3 w-3 rounded-full bg-emerald-500" />

              Fees Collected

            </span>

          </div>



          <div className="mt-6 flex h-64">

            <div className="flex flex-col justify-between pb-7 pr-3 text-xs text-slate-400">

              <span>High</span>

              <span>Medium</span>

              <span>Low</span>

              <span>0</span>

            </div>



            <div className="relative flex min-w-0 flex-1 items-end border-b border-l border-slate-200">

              {[0, 1, 2, 3].map((line) => (

                <div

                  key={line}

                  className="absolute left-0 right-0 border-t border-slate-100"

                  style={{ top: `${line * 30}%` }}

                />

              ))}



              <div className="relative z-10 flex h-full w-full items-end justify-around gap-1 px-1">

                {chartData.map((item) => (

                  <div

                    key={item.day}

                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"

                    title={`${item.day}: ${item.members} members, ${currency(item.fees)} collected`}

                  >

                    <div className="flex h-[90%] w-full items-end justify-center gap-1">

                      <div

                        className="w-2 rounded-t-md bg-blue-500 transition-all sm:w-3"

                        style={{

                          height: `${(item.members / maxMembers) * 100}%`,

                        }}

                      />

                      <div

                        className="w-2 rounded-t-md bg-emerald-500 transition-all sm:w-3"

                        style={{

                          height: `${(item.fees / maxFees) * 100}%`,

                        }}

                      />

                    </div>

                    <span className="mt-2 whitespace-nowrap text-[9px] text-slate-400 sm:text-xs">

                      {item.day}

                    </span>

                  </div>

                ))}

              </div>

            </div>

          </div>



          <p className="mt-3 text-xs text-slate-400">

            Based on member joining dates and recorded payments · {period}

          </p>

        </section>



        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">

          <h2 className="text-xl font-extrabold text-slate-900">

            Member Package Distribution

          </h2>



          <div className="mt-7 flex flex-col items-center gap-7 sm:flex-row sm:justify-around">

            <div

              className="relative flex h-48 w-48 shrink-0 items-center justify-center rounded-full"

              style={{

                background: `conic-gradient(${packageGradient})`,

              }}

            >

              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">

                <span className="text-3xl font-extrabold text-slate-900">

                  {totalMembers}

                </span>

                <span className="text-sm text-slate-500">Members</span>

              </div>

            </div>



            <div className="w-full space-y-5">

              {packageDistribution.length === 0 && (

                <p className="text-sm text-slate-500">

                  No package data available yet.

                </p>

              )}



              {packageDistribution.map((item) => (

                <div

                  key={item.name}

                  className="flex items-center justify-between gap-3 text-sm"

                >

                  <div className="flex items-center gap-2 text-slate-600">

                    <span

                      className="h-3 w-3 shrink-0 rounded-full"

                      style={{ backgroundColor: item.color }}

                    />

                    <span>{item.name}</span>

                  </div>

                  <span className="font-bold text-slate-900">

                    {item.count}

                  </span>

                </div>

              ))}

            </div>

          </div>

        </section>

      </div>



      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">

          <div>

            <h2 className="text-xl font-extrabold text-slate-900">

              Recent Members

            </h2>

            <p className="mt-1 text-sm text-slate-500">

              Latest member registrations

            </p>

          </div>



          <button

            type="button"

            onClick={() => router.push("/members")}

            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"

          >

            View All Members →

          </button>

        </div>



        <div className="overflow-x-auto">

          <table className="w-full min-w-[700px] text-left text-sm">

            <thead className="bg-slate-50 text-slate-500">

              <tr>

                <th className="px-6 py-4 font-semibold">Member ID</th>

                <th className="px-6 py-4 font-semibold">Name</th>

                <th className="px-6 py-4 font-semibold">Mobile</th>

                <th className="px-6 py-4 font-semibold">Package</th>

                <th className="px-6 py-4 font-semibold">Fees Paid</th>

                <th className="px-6 py-4 font-semibold">Status</th>

              </tr>

            </thead>



            <tbody className="divide-y divide-slate-100">

              {loading && (

                <tr>

                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">

                    Loading members...

                  </td>

                </tr>

              )}



              {!loading && recentMembers.map((member) => (

                <tr

                  key={member._id || member.memberId}

                  className="transition hover:bg-slate-50"

                >

                  <td className="whitespace-nowrap px-6 py-4 font-semibold text-blue-600">

                    {member.memberId}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-800">

                    {member.fullName}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-slate-500">

                    {member.mobile}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">

                    {member.packageName}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-800">

                    {currency(Number(member.paidFees || 0))}

                  </td>

                  <td className="px-6 py-4">

                    <span

                      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${

                        member.status === "Active"

                          ? "bg-emerald-50 text-emerald-700"

                          : "bg-amber-50 text-amber-700"

                      }`}

                    >

                      {member.status}

                    </span>

                  </td>

                </tr>

              ))}



              {!loading && !error && recentMembers.length === 0 && (

                <tr>

                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">

                    No members registered yet.

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>



      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">

          <div>

            <h2 className="text-xl font-extrabold text-slate-900">

              Upcoming Expiry

            </h2>

            <p className="mt-1 text-sm text-slate-500">

              Memberships expiring within the next 7 days

            </p>

          </div>



          <button

            type="button"

            onClick={() => router.push("/fees/due")}

            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"

          >

            View Due Members →

          </button>

        </div>



        <div className="overflow-x-auto">

          <table className="w-full min-w-[600px] text-left text-sm">

            <thead className="bg-slate-50 text-slate-500">

              <tr>

                <th className="px-6 py-4 font-semibold">Member ID</th>

                <th className="px-6 py-4 font-semibold">Name</th>

                <th className="px-6 py-4 font-semibold">Expiry Date</th>

                <th className="px-6 py-4 font-semibold">Fees Due</th>

                <th className="px-6 py-4 font-semibold">Status</th>

              </tr>

            </thead>



            <tbody className="divide-y divide-slate-100">

              {!loading && upcomingExpiry.map((member) => (

                <tr

                  key={member._id || member.memberId}

                  className="hover:bg-slate-50"

                >

                  <td className="whitespace-nowrap px-6 py-4 font-semibold text-blue-600">

                    {member.memberId}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4">

                    {member.fullName}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4">

                    {formatDate(member.expiryDate)}

                  </td>

                  <td className="whitespace-nowrap px-6 py-4 font-semibold">

                    {currency(

                      Math.max(

                        0,

                        Number(member.totalFees || 0) -

                          Number(member.paidFees || 0)

                      )

                    )}

                  </td>

                  <td className="px-6 py-4">

                    <span className="whitespace-nowrap rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">

                      Expiring Soon

                    </span>

                  </td>

                </tr>

              ))}



              {!loading && upcomingExpiry.length === 0 && (

                <tr>

                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">

                    No memberships expiring in the next 7 days.

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
        <button
          type="button"
          onClick={() => {
            void loadMembers();
            void loadDueMembers();
            void loadTotalPayments();
          }}

          disabled={loading}

          className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-semibold hover:bg-slate-50 disabled:opacity-50"

        >

          {loading ? "Refreshing..." : "↻ Refresh Dashboard"}

        </button>

      </div>

    </div>

  );

}
