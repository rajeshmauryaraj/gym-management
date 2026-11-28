
import { NextResponse } from "next/server";
import { connectDB } from "../../../src/lib/mongodb";
import Package from "../../../src/models/Package";

export const runtime = "nodejs";

// GET: Only fetch packages already saved in MongoDB.
export async function GET() {
  try {
    await connectDB();

    const packages = await Package.find()
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      packages,
    });
  } catch (error) {
    console.error("Fetch packages error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load packages.",
      },
      { status: 500 }
    );
  }
}

// POST: Create a package only when the user submits the form.
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";
    const duration = Number(body.duration);
    const fees = Number(body.fees);

    if (
      !name ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      !Number.isFinite(fees) ||
      fees < 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid package name, duration and fees.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const escapedName = name.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const existing = await Package.findOne({
      name: {
        $regex: `^${escapedName}$`,
        $options: "i",
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "A package with this name already exists.",
        },
        { status: 409 }
      );
    }

    const newPackage = await Package.create({
      name,
      duration,
      fees,
      isActive: body.isActive !== false,
    });

    return NextResponse.json(
      {
        success: true,
        package: newPackage,
        message: "Package added successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create package error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to add package.",
      },
      { status: 500 }
    );
  }
}
