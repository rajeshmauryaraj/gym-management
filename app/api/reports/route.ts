
import { NextResponse } from "next/server";
import { connectDB } from "../../../src/lib/mongodb";
import Member from "../../../src/models/Member";
import Payment from "../../../src/models/Payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const dateFilter: Record<string, Date> = {};

    if (from) dateFilter.$gte = new Date(`${from}T00:00:00.000Z`);
    if (to) dateFilter.$lte = new Date(`${to}T23:59:59.999Z`);

    const members = await Member.find().lean();
    const paymentQuery: Record<string, unknown> = {};

    if (Object.keys(dateFilter).length) {
      paymentQuery.paymentDate = dateFilter;
    }

    const payments = await Payment.find(paymentQuery)
      .sort({ paymentDate: -1 })
      .lean();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalMembers = members.length;
    const activeMembers = members.filter(
      (m: any) => m.expiryDate && new Date(m.expiryDate) >= today
    ).length;

    const expiredMembers = members.filter(
      (m: any) => m.expiryDate && new Date(m.expiryDate) < today
    ).length;

    const pendingFees = members.reduce(
      (sum: number, m: any) =>
        sum + Math.max(0, Number(m.totalFees || 0) - Number(m.paidFees || 0)),
      0
    );

    const totalCollected = payments.reduce(
      (sum: number, p: any) => sum + Number(p.amount || 0),
      0
    );

    const paymentRows = payments.map((p: any) => {
      const member = members.find(
        (m: any) => String(m._id) === String(p.member)
      );

      return {
        _id: String(p._id),
        receiptNumber: p.receiptNumber || "—",
        memberName: member?.fullName || "Member",
        memberId: member?.memberId || "—",
        amount: Number(p.amount || 0),
        paymentDate: p.paymentDate || p.createdAt || null,
        note: p.note || "",
      };
    });

    const recentMembers = [...members]
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt || b.joinDate || 0).getTime() -
          new Date(a.createdAt || a.joinDate || 0).getTime()
      )
      .slice(0, 10)
      .map((m: any) => ({
        _id: String(m._id),
        memberId: m.memberId || "—",
        fullName: m.fullName || "—",
        mobile: m.mobile || "—",
        joinDate: m.joinDate || m.createdAt || null,
        expiryDate: m.expiryDate || null,
        pending: Math.max(
          0,
          Number(m.totalFees || 0) - Number(m.paidFees || 0)
        ),
      }));

    return NextResponse.json({
      success: true,
      summary: {
        totalMembers,
        activeMembers,
        expiredMembers,
        pendingFees,
        totalCollected,
      },
      payments: paymentRows,
      recentMembers,
    });
  } catch (error) {
    console.error("Reports API error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load reports. Check Member and Payment models." },
      { status: 500 }
    );
  }
}
