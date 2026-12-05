import mongoose, { Schema, models, model } from "mongoose";

const MemberSchema = new Schema(
  {
    memberId: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    gender: { type: String, enum: ["Male", "Female", "Other"], required: true },
    dateOfBirth: { type: Date, default: null },
    address: { type: String, default: "" },
    packageName: { type: String, enum: ["Monthly", "3 Months", "Other"], required: true },
    packageDuration: { type: Number, required: true },
    totalFees: { type: Number, required: true, min: 0 },
    paidFees: { type: Number, default: 0, min: 0 },
    joinDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true },
    status: { type: String, enum: ["Active", "Expired"], default: "Active" },
    notes: { type: String, default: "" },

    // Soft delete: archived members remain in MongoDB and can be restored.
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default models.Member || model("Member", MemberSchema);
