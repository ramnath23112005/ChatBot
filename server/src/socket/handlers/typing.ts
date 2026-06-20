import { getRedis } from '../../config/redis';
import type { AuthenticatedSocket } from '../middleware';
import type { Server as SocketServer } from 'socket.io';

export function setupTypingHandlers(
  io: SocketServer,
  socket: AuthenticatedSocket
): void {
  const userId = socket.userId!;
  const username = socket.username!;

  socket.on('typing:start', async (data: { channelId?: string; conversationId?: string }) => {
    const redis = getRedis();

    if (data.channelId) {
      const key = `typing:${data.channelId}`;
      await redis.sadd(key, userId);
      await redis.expire(key, 10);
      socket.to(`channel:${data.channelId}`).emit('typing:start', {
        userId,
        username,
        channelId: data.channelId,
      });
    }

    if (data.conversationId) {
      socket.to(`user:${userId}`).emit('typing:start', {
        userId,
        username,
        conversationId: data.conversationId,
      });
    }
  });

  socket.on('typing:stop', async (data: { channelId?: string; conversationId?: string }) => {
    const redis = getRedis();

    if (data.channelId) {
      await redis.srem(`typing:${data.channelId}`, userId);
      socket.to(`channel:${data.channelId}`).emit('typing:stop', {
        userId,
        channelId: data.channelId,
      });
    }

    if (data.conversationId) {
      socket.to(`user:${userId}`).emit('typing:stop', {
        userId,
        conversationId: data.conversationId,
      });
    }
  });
}
