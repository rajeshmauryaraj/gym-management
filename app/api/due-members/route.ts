
import { NextResponse } from "next/server";
import { connectDB } from "../../../src/lib/mongodb";
import Member from "../../../src/models/Member";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectDB();

    const members = await Member.find({
      $or: [
        { $expr: { $gt: ["$totalFees", "$paidFees"] } },
        { expiryDate: { $lt: new Date() } },
      ],
    })
      .sort({ expiryDate: 1 })
      .lean();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueMembers = members.map((member: any) => {
      const expiry = new Date(member.expiryDate);
      expiry.setHours(0, 0, 0, 0);

      const daysOverdue = Math.max(
        0,
        Math.floor(
          (today.getTime() - expiry.getTime()) /
            (1000 * 60 * 60 * 24)
        )
      );

      const pendingFees = Math.max(
        0,
        Number(member.totalFees) - Number(member.paidFees)
      );

      return {
        _id: String(member._id),
        memberId: member.memberId,
        fullName: member.fullName,
        mobile: member.mobile,
        email: member.email || "",
        packageName: member.packageName,
        totalFees: member.totalFees,
        paidFees: member.paidFees,
        pendingFees,
        joinDate: member.joinDate,
        expiryDate: member.expiryDate,
        daysOverdue,
        status: member.status,
      };
    });

    return NextResponse.json({
      success: true,
      members: dueMembers,
    });
  } catch (error) {
    console.error("Due members error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load due members." },
      { status: 500 }
    );
  }
}
