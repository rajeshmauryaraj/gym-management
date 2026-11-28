
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function resetPassword() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const username = "admin";
    const newPassword = "Gym@12345";

    const passwordHash = await bcrypt.hash(newPassword, 12);

    const result = await mongoose.connection
      .collection("users")
      .updateOne(
        { username },
        {
          $set: {
            passwordHash,
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      console.log("User admin nahi mila.");
    } else {
      console.log("Password successfully reset!");
      console.log("Username:", username);
      console.log("New password:", newPassword);
    }
  } catch (error) {
    console.error("Password reset failed:", error);
  } finally {
    await mongoose.disconnect();
  }
}

resetPassword();
