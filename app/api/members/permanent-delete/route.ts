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
    // Only archived members can be permanently deleted. Payment/receipt history is retained.
    const result = await Member.deleteOne({ _id: memberMongoId, isDeleted: true });
    if (result.deletedCount !== 1) {
      return NextResponse.json({ success: false, message: "Deleted member not found. Active members cannot be permanently deleted here." }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Member record permanently deleted. Payment/receipt history was retained." });
  } catch (error) {
    console.error("Permanent member delete error:", error);
    return NextResponse.json({ success: false, message: "Unable to permanently delete member." }, { status: 500 });
  }
}
