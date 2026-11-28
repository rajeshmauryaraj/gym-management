
import { NextResponse } from "next/server";
import { connectDB } from "../../../../src/lib/mongodb";
import Payment from "../../../../src/models/Payment";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ receiptNumber: string }> }
) {
  try {
    await connectDB();

    const { receiptNumber } = await context.params;

    const payment = await Payment.findOne({ receiptNumber }).lean();

    if (!payment) {
      return NextResponse.json(
        { success: false, message: "Receipt not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, payment });
  } catch (error) {
    console.error("Fetch receipt error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch receipt." },
      { status: 500 }
    );
  }
}
