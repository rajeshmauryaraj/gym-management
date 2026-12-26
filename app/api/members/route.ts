
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "../../../src/lib/mongodb";
import Member from "../../../src/models/Member";
import Payment from "../../../src/models/Payment";

export const runtime = "nodejs";

type PackageName = "Monthly" | "3 Months" | "Other";

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function createReceiptNumber(): string {
  return `BGG-R-${Date.now()}-${Math.floor(
    100000 + Math.random() * 900000
  )}`;
}

// GET: Fetch active (non-archived) members only
export async function GET() {
  try {
    await connectDB();

    const members = await Member.find({ isDeleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      { success: true, members },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Fetch members error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch members." },
      { status: 500 }
    );
  }
}

// POST: Register member and generate an invoice for any amount paid.
export async function POST(request: Request) {
  const session = await mongoose.startSession();

  try {
    await connectDB();

    const body = await request.json();

    const {
      fullName,
      mobile,
      email,
      gender,
      dateOfBirth,
      address,
      packageName,
      packageDuration,
      totalFees,
      paidFees,
      joinDate,
      notes,
    } = body;

    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof mobile !== "string" ||
      !mobile.trim() ||
      !gender ||
      !["Male", "Female", "Other"].includes(gender) ||
      !["Monthly", "3 Months", "Other"].includes(packageName) ||
      !joinDate
    ) {
      return NextResponse.json(
        { success: false, message: "Please fill all required fields correctly." },
        { status: 400 }
      );
    }

    if (!/^[0-9]{10}$/.test(mobile.trim())) {
      return NextResponse.json(
        { success: false, message: "Enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const duration = Number(packageDuration);
    const fees = Number(totalFees);
    const paid = Number(paidFees ?? 0);

    if (
      !Number.isInteger(duration) ||
      duration < 1 ||
      !Number.isFinite(fees) ||
      fees <= 0 ||
      !Number.isFinite(paid) ||
      paid < 0 ||
      paid > fees
    ) {
      return NextResponse.json(
        { success: false, message: "Please check package duration and fees." },
        { status: 400 }
      );
    }

    if (
      (packageName === "Monthly" && (duration !== 30 || fees !== 1000)) ||
      (packageName === "3 Months" && (duration !== 90 || fees !== 2400))
    ) {
      return NextResponse.json(
        { success: false, message: "The selected package details are invalid." },
        { status: 400 }
      );
    }

    const joiningDate = new Date(`${joinDate}T00:00:00`);

    if (Number.isNaN(joiningDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid joining date." },
        { status: 400 }
      );
    }

    // Membership validity is based on the joining date.
    const expiryDate = addDays(joiningDate, duration);
    const now = new Date();

    let createdMember: Record<string, unknown> | null = null;
    let receiptNumber: string | null = null;

    await session.withTransaction(async () => {
      const existingMember = await Member.findOne({
        mobile: mobile.trim(),
      }).session(session);

      if (existingMember) {
        throw new Error("MOBILE_ALREADY_REGISTERED");
      }

      const lastMember = await Member.findOne({
        memberId: /^BGG-\d+$/,
      })
        .sort({ createdAt: -1 })
        .select("memberId")
        .session(session)
        .lean();

      const lastNumber = lastMember?.memberId
        ? Number(lastMember.memberId.replace("BGG-", ""))
        : 10000;

      const memberId = `BGG-${lastNumber + 1}`;

      const [member] = await Member.create(
        [
          {
            memberId,
            fullName: fullName.trim(),
            mobile: mobile.trim(),
            email: typeof email === "string" ? email.trim() : "",
            gender,
            dateOfBirth: dateOfBirth || null,
            address: typeof address === "string" ? address.trim() : "",
            packageName,
            packageDuration: duration,
            totalFees: fees,
            paidFees: paid,
            joinDate: joiningDate,
            expiryDate,
            status: expiryDate > now ? "Active" : "Expired",
            isDeleted: false,
            deletedAt: null,
            notes: typeof notes === "string" ? notes.trim() : "",
          },
        ],
        { session }
      );

      // Case 2: No payment at registration — no receipt yet.
      // Cases 1 and 3: Save a separate invoice for the amount received.
      if (paid > 0) {
        receiptNumber = createReceiptNumber();

        await Payment.create(
          [
            {
              receiptNumber,
              member: member._id,
              memberId: member.memberId,
              memberName: member.fullName,
              mobile: member.mobile,
              amount: paid,
              packageName: member.packageName,
              packageDuration: duration,
              paymentDate: now,
              previousExpiryDate: expiryDate,
              newExpiryDate: expiryDate,
              note: "Registration payment",
            },
          ],
          { session }
        );
      }

      createdMember = member.toObject();
    });

    return NextResponse.json(
      {
        success: true,
        message:
          paid > 0
            ? "Member registered and payment receipt generated successfully!"
            : "Member registered successfully! Fees are pending.",
        member: createdMember,
        receiptNumber,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Add member error:", error);

    const message =
      error instanceof Error ? error.message : "";

    if (message === "MOBILE_ALREADY_REGISTERED") {
      return NextResponse.json(
        { success: false, message: "This mobile number is already registered." },
        { status: 409 }
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { success: false, message: "Duplicate member record. Please retry." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to register member or save its payment receipt.",
      },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
}

// PATCH: Collect pending registration fees.
// This does not renew the membership or add the package days again.
export async function PATCH(request: Request) {
  const session = await mongoose.startSession();

  try {
    await connectDB();

    const body = await request.json();
    const { memberMongoId, amount, note } = body;

    const paymentAmount = Number(amount);

    if (
      typeof memberMongoId !== "string" ||
      !mongoose.isValidObjectId(memberMongoId) ||
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid member and payment amount.",
        },
        { status: 400 }
      );
    }

    let updatedMember: Record<string, unknown> | null = null;
    let receiptNumber = "";

    await session.withTransaction(async () => {
      const member = await Member.findById(memberMongoId).session(session);

      if (!member) {
        throw new Error("MEMBER_NOT_FOUND");
      }

      const total = Number(member.totalFees || 0);
      const paid = Number(member.paidFees || 0);
      const pending = Math.max(0, total - paid);

      if (pending <= 0) {
        throw new Error("NO_PENDING_FEES");
      }

      if (paymentAmount > pending + 0.001) {
        throw new Error("PAYMENT_EXCEEDS_PENDING");
      }

      const joinDate = new Date(member.joinDate);
      const duration = Number(member.packageDuration);

      if (
        Number.isNaN(joinDate.getTime()) ||
        !Number.isInteger(duration) ||
        duration < 1
      ) {
        throw new Error("INVALID_MEMBER_DETAILS");
      }

      const now = new Date();
      const newPaid = Math.min(total, paid + paymentAmount);

      member.paidFees = newPaid;

      // Only when the registration fee is fully paid, set the
      // expiry from the original join date. Never extend twice.
      if (newPaid >= total) {
        const expiry = addDays(joinDate, duration);
        member.expiryDate = expiry;
        member.status = expiry > now ? "Active" : "Expired";
      }

      await member.save({ session });

      receiptNumber = createReceiptNumber();

      const expiryDate = new Date(member.expiryDate);

      await Payment.create(
        [
          {
            receiptNumber,
            member: member._id,
            memberId: member.memberId,
            memberName: member.fullName,
            mobile: member.mobile,
            amount: paymentAmount,
            packageName: member.packageName,
            packageDuration: duration,
            paymentDate: now,
            previousExpiryDate: expiryDate,
            newExpiryDate: expiryDate,
            note: typeof note === "string" ? note.trim() : "",
          },
        ],
        { session }
      );

      updatedMember = member.toObject();
    });

    return NextResponse.json(
      {
        success: true,
        message: `Payment of ₹${paymentAmount} recorded successfully.`,
        receiptNumber,
        member: updatedMember,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Pending fee payment error:", error);

    const message =
      error instanceof Error ? error.message : "";

    const knownErrors: Record<string, { message: string; status: number }> = {
      MEMBER_NOT_FOUND: {
        message: "Member not found.",
        status: 404,
      },
      NO_PENDING_FEES: {
        message: "No pending fees for this member.",
        status: 400,
      },
      PAYMENT_EXCEEDS_PENDING: {
        message: "Payment exceeds the remaining balance.",
        status: 400,
      },
      INVALID_MEMBER_DETAILS: {
        message: "Member joining date or package duration is invalid.",
        status: 400,
      },
    };

    if (knownErrors[message]) {
      return NextResponse.json(
        {
          success: false,
          message: knownErrors[message].message,
        },
        { status: knownErrors[message].status }
      );
    }

    return NextResponse.json(
      { success: false, message: "Unable to record the payment." },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
}

// PUT: Update existing member details without creating a new invoice
export async function PUT(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      memberMongoId,
      fullName,
      mobile,
      email,
      gender,
      dateOfBirth,
      address,
      packageName,
      packageDuration,
      totalFees,
      paidFees,
      joinDate,
      notes,
    } = body;

    // Validate member ID
    if (
      typeof memberMongoId !== "string" ||
      !mongoose.isValidObjectId(memberMongoId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid member ID." },
        { status: 400 }
      );
    }

    // Validate required fields
    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof mobile !== "string" ||
      !/^[0-9]{10}$/.test(mobile.trim()) ||
      !["Male", "Female", "Other"].includes(gender) ||
      !["Monthly", "3 Months", "Other"].includes(packageName) ||
      !joinDate
    ) {
      return NextResponse.json(
        { success: false, message: "Please check all required member details." },
        { status: 400 }
      );
    }

    const duration = Number(packageDuration);
    const fees = Number(totalFees);
    const paid = Number(paidFees);

    if (
      !Number.isInteger(duration) ||
      duration < 1 ||
      !Number.isFinite(fees) ||
      fees <= 0 ||
      !Number.isFinite(paid) ||
      paid < 0 ||
      paid > fees
    ) {
      return NextResponse.json(
        { success: false, message: "Please check package duration and fees." },
        { status: 400 }
      );
    }

    if (
      (packageName === "Monthly" && (duration !== 30 || fees !== 1000)) ||
      (packageName === "3 Months" && (duration !== 90 || fees !== 2400))
    ) {
      return NextResponse.json(
        { success: false, message: "The selected package details are invalid." },
        { status: 400 }
      );
    }

    const joiningDate = new Date(`${joinDate}T00:00:00`);

    if (Number.isNaN(joiningDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid joining date." },
        { status: 400 }
      );
    }

    const birthDate = dateOfBirth ? new Date(dateOfBirth) : null;

    if (birthDate && Number.isNaN(birthDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid date of birth." },
        { status: 400 }
      );
    }

    // Find existing member
    const member = await Member.findOne({
      _id: memberMongoId,
      isDeleted: { $ne: true },
    });

    if (!member) {
      return NextResponse.json(
        { success: false, message: "Member not found." },
        { status: 404 }
      );
    }

    // Check duplicate mobile number
    const duplicateMobile = await Member.findOne({
      mobile: mobile.trim(),
      _id: { $ne: memberMongoId },
    });

    if (duplicateMobile) {
      return NextResponse.json(
        { success: false, message: "This mobile number is already registered." },
        { status: 409 }
      );
    }

    // Update existing member only
    const expiryDate = addDays(joiningDate, duration);

    member.fullName = fullName.trim();
    member.mobile = mobile.trim();
    member.email = typeof email === "string" ? email.trim() : "";
    member.gender = gender;
    member.dateOfBirth = birthDate;
    member.address = typeof address === "string" ? address.trim() : "";
    member.packageName = packageName;
    member.packageDuration = duration;
    member.totalFees = fees;
    member.paidFees = paid;
    member.joinDate = joiningDate;
    member.expiryDate = expiryDate;
    member.status = expiryDate > new Date() ? "Active" : "Expired";
    member.notes = typeof notes === "string" ? notes.trim() : "";

    await member.save();
    
    // Update existing registration invoice
await Payment.updateMany(
  {
    member: member._id,
    note: "Registration payment",
  },
  {
    $set: {
      memberName: member.fullName,
      mobile: member.mobile,
      packageName: member.packageName,
      packageDuration: member.packageDuration,
      previousExpiryDate: expiryDate,
      newExpiryDate: expiryDate,
    },
  }
);

    return NextResponse.json(
      {
        success: true,
        message: "Member updated successfully.",
        member,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Update member error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update member. Please try again.",
      },
      { status: 500 }
    );
  }
}
