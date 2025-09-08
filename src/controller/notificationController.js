import Notification from "../model/Notification.js";


class NotificationController {
  // Create & send notification
  static createNotification = async (req, res, next) => {
    try {
      const { user, sender, type, entityType, entityId, message, meta } = req.body;

      const notification = await Notification.create({
        user,
        sender,
        type,
        entityType,
        entityId,
        message,
        meta,
      });

      // emit real-time notification to connected user
      if (req.io) {
        req.io.to(user.toString()).emit('notification', notification);
      }

      res.status(201).json({ success: true, notification });
    } catch (err) {
      next(err);
    }
  }

  // Get all notifications for a user
  static getNotifications = async (req, res, next) => {
    try {
      const userId = req.user._id;
      const notifications = await Notification.find({ user: userId })
        .populate('sender', 'username avatar')
        .sort({ createdAt: -1 });

      res.json({ success: true, notifications });
    } catch (err) {
      next(err);
    }
  }

  // Mark as read
  static markAsRead = async (req, res, next) => {
    try {
      const { id } = req.params;
      const notification = await Notification.findByIdAndUpdate(
        id,
        { isRead: true },
        { new: true }
      );
      res.json({ success: true, notification });
    } catch (err) {
      next(err);
    }
  }
}

export default NotificationController;
