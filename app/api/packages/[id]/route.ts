
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "../../../../src/lib/mongodb";
import Package from "../../../../src/models/Package";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid package ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const updates: Record<string, string | number | boolean> = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return NextResponse.json(
          { success: false, message: "Package name is required." },
          { status: 400 }
        );
      }
      updates.name = body.name.trim();
    }

    if (body.duration !== undefined) {
      const duration = Number(body.duration);
      if (!Number.isInteger(duration) || duration < 1) {
        return NextResponse.json(
          { success: false, message: "Duration must be at least 1 day." },
          { status: 400 }
        );
      }
      updates.duration = duration;
    }

    if (body.fees !== undefined) {
      const fees = Number(body.fees);
      if (!Number.isFinite(fees) || fees < 0) {
        return NextResponse.json(
          { success: false, message: "Fees cannot be negative." },
          { status: 400 }
        );
      }
      updates.fees = fees;
    }

    if (body.isActive !== undefined) {
      updates.isActive = Boolean(body.isActive);
    }

    await connectDB();

    if (typeof updates.name === "string") {
      const duplicate = await Package.findOne({
        _id: { $ne: id },
        name: { $regex: `^${updates.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
      });

      if (duplicate) {
        return NextResponse.json(
          { success: false, message: "Another package already uses this name." },
          { status: 409 }
        );
      }
    }

    const updated = await Package.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Package not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      package: updated,
      message: "Package updated successfully.",
    });
  } catch (error) {
    console.error("Update package error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update package." },
      { status: 500 }
    );
  }
}
