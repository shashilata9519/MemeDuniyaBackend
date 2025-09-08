// models/Notification.js

import mongoose from "mongoose";


const NotificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // receiver
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // actor
    type: {
      type: String,
      enum: ['follow', 'like', 'comment', 'mention', 'system','saved','post'],
      required: true,
    },
    entityType: { type: String, enum: ['meme', 'comment', 'user', 'system','post'] },
    entityId: { type: mongoose.Schema.Types.ObjectId }, // e.g. memeId or commentId
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    meta: { type: Object, default: {} }, // extra payload
  },
  { timestamps: true }
);
export default  mongoose.model('Notification', NotificationSchema);

