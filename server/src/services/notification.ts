import { Notification } from '../models/Notification';
import { getRedis } from '../config/redis';

interface PushNotificationData {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export async function createNotification(
  userId: string,
  type: 'message' | 'call' | 'mention' | 'friend_request',
  title: string,
  body: string,
  data?: Record<string, unknown>
) {
  const notification = await Notification.create({
    user: userId,
    type,
    title,
    body,
    data,
  });

  await sendPushNotification(userId, { title, body, data });
  return notification;
}

async function sendPushNotification(
  userId: string,
  { title, body, data }: PushNotificationData
): Promise<void> {
  const redis = getRedis();
  const socketId = await redis.get(`user:socket:${userId}`);
  if (socketId) {
    await redis.publish(
      'notifications',
      JSON.stringify({
        socketId,
        event: 'notification:new',
        data: { title, body, data },
      })
    );
  }
}

export async function getNotifications(
  userId: string,
  page: number = 1,
  limit: number = 50
) {
  const skip = (page - 1) * limit;
  const [notifications, total] = await Promise.all([
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments({ user: userId }),
  ]);

  return { notifications, total, page, limit, hasMore: skip + notifications.length < total };
}

export async function markNotificationRead(
  notificationId: string,
  userId: string
) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { read: true },
    { new: true }
  );
}

export async function markAllNotificationsRead(userId: string) {
  return Notification.updateMany(
    { user: userId, read: false },
    { read: true }
  );
}
