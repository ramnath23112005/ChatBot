import type { AuthenticatedSocket } from '../middleware';
import type { Server as SocketServer } from 'socket.io';

export function setupWebRTCHandlers(
  io: SocketServer,
  socket: AuthenticatedSocket
): void {
  const userId = socket.userId!;

  socket.on('call:offer', (data: { sdp: string; to: string; callType: string }) => {
    io.to(`user:${data.to}`).emit('call:offer', {
      sdp: data.sdp,
      from: userId,
      callType: data.callType,
    });
  });

  socket.on('call:answer', (data: { sdp: string; to: string }) => {
    io.to(`user:${data.to}`).emit('call:answer', {
      sdp: data.sdp,
      from: userId,
    });
  });

  socket.on('call:ice-candidate', (data: { candidate: RTCIceCandidateInit; to: string }) => {
    io.to(`user:${data.to}`).emit('call:ice-candidate', {
      candidate: data.candidate,
      from: userId,
    });
  });

  socket.on('call:end', (data: { to: string }) => {
    io.to(`user:${data.to}`).emit('call:end', {
      from: userId,
    });
  });

  socket.on('call:join', (data: { room: string }) => {
    socket.join(`call:${data.room}`);
    socket.to(`call:${data.room}`).emit('call:user-joined', {
      userId,
    });
  });

  socket.on('call:leave', (data: { room: string }) => {
    socket.leave(`call:${data.room}`);
    socket.to(`call:${data.room}`).emit('call:user-left', {
      userId,
    });
  });
}
