
import mongoose, { Schema, models, model } from "mongoose";

const PackageSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    duration: {
      type: Number,
      required: true,
      min: 1,
    },
    fees: {
      type: Number,
      required: true,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default models.Package || model("Package", PackageSchema);
