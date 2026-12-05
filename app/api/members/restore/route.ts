import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "../../../../src/lib/mongodb";
import Member from "../../../../src/models/Member";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await connectDB();
    const { memberMongoId } = await request.json();
    if (typeof memberMongoId !== "string" || !mongoose.isValidObjectId(memberMongoId)) {
      return NextResponse.json({ success: false, message: "Please provide a valid member." }, { status: 400 });
    }
    const member = await Member.findOneAndUpdate(
      { _id: memberMongoId, isDeleted: true },
      { $set: { isDeleted: false, deletedAt: null } },
      { new: true }
    );
    if (!member) return NextResponse.json({ success: false, message: "Deleted member not found or already restored." }, { status: 404 });
    return NextResponse.json({ success: true, message: "Member activated and moved back to Members." });
  } catch (error) {
    console.error("Restore member error:", error);
    return NextResponse.json({ success: false, message: "Unable to restore member." }, { status: 500 });
  }
}
