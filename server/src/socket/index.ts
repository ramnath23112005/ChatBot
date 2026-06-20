import { Server as SocketServer } from 'socket.io';
import type { AuthenticatedSocket } from './middleware';
import { socketAuth } from './middleware';
import { setupPresenceHandlers } from './handlers/presence';
import { setupMessagingHandlers } from './handlers/messaging';
import { setupTypingHandlers } from './handlers/typing';
import { setupWebRTCHandlers } from './handlers/webrtc';
import { getRedis } from '../config/redis';

export function initializeSocket(io: SocketServer): void {
  io.use(socketAuth);

  io.on('connection', async (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    console.log(`User connected: ${userId}`);

    await socket.join(`user:${userId}`);

    setupPresenceHandlers(io, socket);
    setupMessagingHandlers(io, socket);
    setupTypingHandlers(io, socket);
    setupWebRTCHandlers(io, socket);

    // Redis pub/sub for horizontal scaling
    const redis = getRedis();
    const subscriber = redis.duplicate();

    await subscriber.subscribe('notifications', 'events');

    subscriber.on('message', (_channel, message) => {
      try {
        const parsed = JSON.parse(message);
        if (parsed.socketId === socket.id) {
          io.to(socket.id).emit(parsed.event, parsed.data);
        }
      } catch {
        // Ignore parse errors
      }
    });

    socket.on('room:join', (room: string) => {
      socket.join(room);
    });

    socket.on('room:leave', (room: string) => {
      socket.leave(room);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId}`);
      subscriber.unsubscribe();
      subscriber.disconnect();
    });
  });
}
