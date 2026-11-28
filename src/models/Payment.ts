
import mongoose, { Schema, models, model } from "mongoose";

const PaymentSchema = new Schema(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    member: {
      type: Schema.Types.ObjectId,
      ref: "Member",
      required: true,
      index: true,
    },

    memberId: {
      type: String,
      required: true,
    },

    memberName: {
      type: String,
      required: true,
    },

    mobile: {
      type: String,
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    packageName: {
      type: String,
      enum: ["Monthly", "3 Months", "Other"],
      required: true,
    },

    packageDuration: {
      type: Number,
      required: true,
      min: 1,
    },

    paymentDate: {
      type: Date,
      default: Date.now,
      required: true,
    },

    previousExpiryDate: {
      type: Date,
      required: true,
    },

    newExpiryDate: {
      type: Date,
      required: true,
    },

    note: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

export default models.Payment || model("Payment", PaymentSchema);
