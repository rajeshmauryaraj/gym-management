
import { NextResponse } from "next/server";
import { connectDB } from "../../../../src/lib/mongodb";
import { compare } from "bcryptjs";
import { SignJWT } from "jose";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: "Enter username and password." },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await mongoose.connection
      .collection("users")
      .findOne({ username });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { success: false, message: "Incorrect username or password." },
        { status: 401 }
      );
    }

    const validPassword = await compare(password, user.passwordHash);

    if (!validPassword) {
      return NextResponse.json(
        { success: false, message: "Incorrect username or password." },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
      throw new Error("JWT_SECRET must be configured with at least 32 characters.");
    }

    const token = await new SignJWT({
      username: user.username,
      sub: String(user._id),
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("8h")
      .sign(new TextEncoder().encode(secret));

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
    });

    response.cookies.set("gym_admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch (error) {
    console.error("Login API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to sign in. Please try again." },
      { status: 500 }
    );
  }
}
