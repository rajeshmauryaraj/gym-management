
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "../../../src/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("Database connection not established.");
    }

    await db.admin().ping();

    const collections = await db.listCollections().toArray();

    return NextResponse.json({
      success: true,
      message: "MongoDB connected successfully!",
      database: db.databaseName,
      collections: collections.map((item) => item.name),
    });
  } catch (error) {
    console.error("DB TEST ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Database connection failed",
      },
      { status: 500 }
    );
  }
}
