
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { connectDB } from "../../../../src/lib/mongodb";
import Member from "../../../../src/models/Member";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const memberId = body?.memberId;

    if (!memberId || typeof memberId !== "string") {
      return NextResponse.json(
        { success: false, message: "Member ID is required." },
        { status: 400 }
      );
    }

    // Read SMTP settings from .env.local
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || user;

    if (!host || !user || !pass || !from) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Email settings missing. Please configure SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS in .env.local.",
        },
        { status: 500 }
      );
    }

    await connectDB();

    const member = await Member.findById(memberId).lean();

    if (!member) {
      return NextResponse.json(
        { success: false, message: "Member not found." },
        { status: 404 }
      );
    }

    if (!member.email?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "This member has no email address saved.",
        },
        { status: 400 }
      );
    }

    const totalFees = Number(member.totalFees || 0);
    const paidFees = Number(member.paidFees || 0);
    const pendingFees = Math.max(0, totalFees - paidFees);

    const expiryDate = new Date(member.expiryDate);
    const today = new Date();

    expiryDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const daysOverdue = Math.max(
      0,
      Math.floor(
        (today.getTime() - expiryDate.getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );

    const formattedExpiry = expiryDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    const formattedPending = pendingFees.toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });

    const subject =
      pendingFees > 0
        ? "Gym Membership Fees Reminder"
        : "Gym Membership Renewal Reminder";

    const paymentMessage =
      pendingFees > 0
        ? `Your pending gym membership fees are ${formattedPending}.`
        : "Your membership renewal is due.";

    const expiryMessage =
      daysOverdue > 0
        ? `Your membership expired on ${formattedExpiry}, which is ${daysOverdue} days ago.`
        : `Your current membership expiry date is ${formattedExpiry}.`;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    await transporter.sendMail({
      from,
      to: member.email,
      subject,
      text: [
        `Hello ${member.fullName},`,
        "",
        paymentMessage,
        expiryMessage,
        "",
        "Kindly deposit any pending fees or renew your gym membership as soon as possible.",
        "",
        "Thank you,",
        "Gym Management",
      ].join("\n"),
    });

    return NextResponse.json({
      success: true,
      message: `Reminder email sent to ${member.email}.`,
    });
  } catch (error) {
    console.error("Due member email reminder error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Email could not be sent. Please check SMTP settings and server logs.",
      },
      { status: 500 }
    );
  }
}
