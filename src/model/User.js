import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    username: { type: String, required: true, unique: true, trim: true },
    bio: { type: String, trim: true },
    avatar: { type: String, default: "" },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", index: true }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", index: true }],
    memeCount: { type: Number, default: 0 },
    joined: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

// Additional compound index for search
userSchema.index({ username: "text", bio: "text" });

export default mongoose.model("User", userSchema);
