import mongoose from "mongoose";

// Reply Schema
const replySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // Likes on reply
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

// Comment Schema
const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // Likes on comment
    replies: [replySchema], // Nested replies
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const memeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    fileUrl: { type: String, required: true },
    fileType: { type: String, required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [commentSchema],
    savedMemes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", index: true }],
    tags: [{ type: String, trim: true, index: true }],
    views: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now, index: true }
  },
  { timestamps: true }
);

memeSchema.index({ author: 1, createdAt: -1 });

export default mongoose.model("Meme", memeSchema);
