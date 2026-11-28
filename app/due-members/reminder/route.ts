
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { connectDB } from "../../../src/lib/mongodb";
import Member from "../../../src/models/Member";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { memberId } = await request.json();

    if (!memberId || typeof memberId !== "string") {
      return NextResponse.json(
        { success: false, message: "Member ID is required." },
        { status: 400 }
      );
    }

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || user;

    if (!host || !user || !pass || !from) {
      return NextResponse.json(
        {
          success: false,
          message: "Email SMTP settings are missing from .env.local.",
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
        { success: false, message: "This member has no email address saved." },
        { status: 400 }
      );
    }

    const pendingFees = Math.max(
      0,
      Number(member.totalFees || 0) - Number(member.paidFees || 0)
    );

    const expiryDate = new Date(member.expiryDate);
    const today = new Date();

    expiryDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const daysOverdue = Math.max(
      0,
      Math.floor(
        (today.getTime() - expiryDate.getTime()) / (1000 * 60 * 60 * 24)
      )
    );

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const subject =
      pendingFees > 0
        ? "Reminder: Pending Gym Membership Fees"
        : "Reminder: Gym Membership Renewal";

    const amountMessage =
      pendingFees > 0
        ? `Your pending membership fee is ₹${pendingFees.toLocaleString("en-IN")}.`
        : "Your membership renewal is due.";

    const overdueMessage =
      daysOverdue > 0
        ? `Your membership expiry date was ${expiryDate.toLocaleDateString("en-IN")}, and it is overdue by ${daysOverdue} day(s).`
        : `Your membership expiry date is ${expiryDate.toLocaleDateString("en-IN")}.`;

    await transporter.sendMail({
      from,
      to: member.email,
      subject,
      text: [
        `Hello ${member.fullName},`,
        "",
        amountMessage,
        overdueMessage,
        "Kindly deposit any pending fees or renew your membership as soon as possible.",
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
    console.error("Send due reminder error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to send email reminder. Check SMTP settings.",
      },
      { status: 500 }
    );
  }
}
