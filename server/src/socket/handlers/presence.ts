import { User } from '../../models/User';
import { getRedis } from '../../config/redis';
import type { AuthenticatedSocket } from '../middleware';
import type { Server as SocketServer } from 'socket.io';

export function setupPresenceHandlers(
  io: SocketServer,
  socket: AuthenticatedSocket
): void {
  const userId = socket.userId!;

  const updateStatus = async (status: string) => {
    await User.findByIdAndUpdate(userId, { status, lastSeen: new Date() });
    const redis = getRedis();
    await redis.set(`user:status:${userId}`, status);
    await redis.set(`user:socket:${userId}`, socket.id);
    io.emit('presence:update', { userId, status });
  };

  socket.on('presence:update', async (data: { status: string }) => {
    const validStatuses = ['online', 'idle', 'dnd', 'offline'];
    if (validStatuses.includes(data.status)) {
      await updateStatus(data.status);
    }
  });

  socket.on('disconnect', async () => {
    await User.findByIdAndUpdate(userId, {
      status: 'offline',
      lastSeen: new Date(),
    });
    const redis = getRedis();
    await redis.del(`user:socket:${userId}`);
    io.emit('presence:update', { userId, status: 'offline' });
  });
}
