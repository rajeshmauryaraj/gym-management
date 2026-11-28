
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

function isValidPackage(value: unknown): value is PackageName {
  return ["Monthly", "3 Months", "Other"].includes(String(value));
}

// GET: Fetch payment history
export async function GET() {
  try {
    await connectDB();

    const payments = await Payment.find({})
      .sort({ paymentDate: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      payments,
    });
  } catch (error) {
    console.error("Fetch payment history error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch payment history.",
      },
      { status: 500 }
    );
  }
}

// POST: Collect payment and update membership
export async function POST(request: Request) {
  const session = await mongoose.startSession();

  try {
    await connectDB();

    const body = await request.json();

    const {
      memberMongoId,
      amount,
      packageName,
      packageDuration,
      packageFee,
      isRenewal,
      note,
    } = body;

    const paymentAmount = Number(amount);
    const duration = Number(packageDuration);
    const fee = Number(packageFee);

    if (
      typeof memberMongoId !== "string" ||
      !mongoose.isValidObjectId(memberMongoId) ||
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0 ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      !isValidPackage(packageName) ||
      typeof isRenewal !== "boolean"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter valid payment and package details.",
        },
        { status: 400 }
      );
    }

    if (
      (packageName === "Monthly" && duration !== 30) ||
      (packageName === "3 Months" && duration !== 90)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "The selected package duration is invalid.",
        },
        { status: 400 }
      );
    }

    if (
      packageName === "Monthly" &&
      Number(packageFee) !== 1000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Monthly package fee must be ₹1000.",
        },
        { status: 400 }
      );
    }

    if (
      packageName === "3 Months" &&
      Number(packageFee) !== 2400
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "3 Months package fee must be ₹2400.",
        },
        { status: 400 }
      );
    }

    if (
      packageName === "Other" &&
      (!Number.isFinite(fee) || fee <= 0)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid custom package fee.",
        },
        { status: 400 }
      );
    }

    let receiptNumber = "";
    let updatedMemberId = "";

    await session.withTransaction(async () => {
      const member = await Member.findById(memberMongoId).session(session);

      if (!member) {
        throw new Error("MEMBER_NOT_FOUND");
      }

      const currentTotal = Number(member.totalFees || 0);
      const currentPaid = Number(member.paidFees || 0);

      const pendingFees = Math.max(0, currentTotal - currentPaid);

      const joinDate = new Date(member.joinDate);
      const oldExpiry = new Date(member.expiryDate);
      const now = new Date();

      if (
        Number.isNaN(joinDate.getTime()) ||
        Number.isNaN(oldExpiry.getTime())
      ) {
        throw new Error("INVALID_MEMBER_DATES");
      }

      let paymentPackageName: PackageName;
      let paymentDuration: number;
      let previousExpiryDate = oldExpiry;
      let newExpiryDate = oldExpiry;

      if (isRenewal) {
        // Renewal is only allowed when the previous package has no balance.
        if (pendingFees > 0) {
          throw new Error("REGISTRATION_BALANCE_PENDING");
        }

        // Keep renewal payment complete to avoid confusing
        // registration balances with renewal balances.
        if (Math.abs(paymentAmount - fee) > 0.001) {
          throw new Error("RENEWAL_AMOUNT_MISMATCH");
        }

        paymentPackageName = packageName;
        paymentDuration = duration;

        // Renewal days are added to the existing expiry date.
        newExpiryDate = addDays(oldExpiry, duration);

        member.packageName = packageName;
        member.packageDuration = duration;
        member.totalFees = fee;
        member.paidFees = fee;
        member.expiryDate = newExpiryDate;
        member.status = newExpiryDate > now ? "Active" : "Expired";
      } else {
        // Initial registration balance must use the original package.
        if (pendingFees <= 0) {
          throw new Error("NO_PENDING_BALANCE");
        }

        if (paymentAmount > pendingFees + 0.001) {
          throw new Error("PAYMENT_EXCEEDS_PENDING");
        }

        if (
          packageName !== member.packageName ||
          duration !== Number(member.packageDuration)
        ) {
          throw new Error("REGISTRATION_PACKAGE_MISMATCH");
        }

        paymentPackageName = member.packageName as PackageName;
        paymentDuration = Number(member.packageDuration);

        const newPaidFees = currentPaid + paymentAmount;

        member.paidFees = Math.min(newPaidFees, currentTotal);

        // Do not add package days again for registration payments.
        // When fully paid, calculate expiry from the original join date.
        if (member.paidFees >= currentTotal) {
          newExpiryDate = addDays(
            joinDate,
            Number(member.packageDuration)
          );

          member.expiryDate = newExpiryDate;
          member.status = newExpiryDate > now ? "Active" : "Expired";
        } else {
          // Partial payment: preserve the existing membership dates.
          newExpiryDate = oldExpiry;
        }
      }

      await member.save({ session });

      // Unique receipt identifier for this payment.
      receiptNumber = `BGG-R-${Date.now()}-${Math.floor(
        100000 + Math.random() * 900000
      )}`;

      await Payment.create(
        [
          {
            receiptNumber,
            member: member._id,
            memberId: member.memberId,
            memberName: member.fullName,
            mobile: member.mobile,
            amount: paymentAmount,
            packageName: paymentPackageName,
            packageDuration: paymentDuration,
            paymentDate: now,
            previousExpiryDate,
            newExpiryDate,
            note: typeof note === "string" ? note.trim() : "",
          },
        ],
        { session }
      );

      updatedMemberId = String(member._id);
    });

    const updatedMember = await Member.findById(updatedMemberId).lean();

    return NextResponse.json(
      {
        success: true,
        message: "Payment recorded successfully.",
        receiptNumber,
        member: updatedMember,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Collect payment error:", error);

    const message =
      error instanceof Error ? error.message : "UNKNOWN_ERROR";

    const errors: Record<
      string,
      { message: string; status: number }
    > = {
      MEMBER_NOT_FOUND: {
        message: "Member not found.",
        status: 404,
      },
      INVALID_MEMBER_DATES: {
        message: "Member dates are invalid.",
        status: 400,
      },
      REGISTRATION_BALANCE_PENDING: {
        message: "Please clear the previous registration balance first.",
        status: 400,
      },
      RENEWAL_AMOUNT_MISMATCH: {
        message: "For renewal, payment must equal the full package fee.",
        status: 400,
      },
      NO_PENDING_BALANCE: {
        message: "No registration balance is pending. Please select renewal.",
        status: 400,
      },
      PAYMENT_EXCEEDS_PENDING: {
        message: "Payment exceeds the remaining balance.",
        status: 400,
      },
      REGISTRATION_PACKAGE_MISMATCH: {
        message: "Registration payment must use the original package.",
        status: 400,
      },
    };

    const knownError = errors[message];

    if (knownError) {
      return NextResponse.json(
        {
          success: false,
          message: knownError.message,
        },
        { status: knownError.status }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Payment could not be recorded. Please check the server logs.",
      },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
}
