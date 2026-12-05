import { NextResponse } from "next/server";
import { connectDB } from "../../../src/lib/mongodb";
import Member from "../../../src/models/Member";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectDB();
    const members = await Member.find({ isDeleted: true }).sort({ deletedAt: -1, updatedAt: -1 }).lean();
    return NextResponse.json({ success: true, members }, { status: 200 });
  } catch (error) {
    console.error("Fetch recover members error:", error);
    return NextResponse.json({ success: false, message: "Unable to fetch deleted members." }, { status: 500 });
  }
}
