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
      { _id: memberMongoId, isDeleted: { $ne: true } },
      { $set: { isDeleted: true, deletedAt: new Date() } },
      { new: true }
    );
    if (!member) return NextResponse.json({ success: false, message: "Member not found or already moved." }, { status: 404 });
    return NextResponse.json({ success: true, message: "Member moved to Recover Members successfully." });
  } catch (error) {
    console.error("Archive member error:", error);
    return NextResponse.json({ success: false, message: "Unable to move member to Recover Members." }, { status: 500 });
  }
}
