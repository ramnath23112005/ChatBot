import { Socket } from 'socket.io';
import { verifyToken } from '../utils/jwt';
import { User } from '../models/User';

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  userEmail?: string;
  username?: string;
}

export async function socketAuth(
  socket: AuthenticatedSocket,
  next: (err?: Error) => void
): Promise<void> {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token || typeof token !== 'string') {
      return next(new Error('Authentication required'));
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId).select('username displayName');
    if (!user) {
      return next(new Error('User not found'));
    }

    socket.userId = decoded.userId;
    socket.userEmail = decoded.email;
    socket.username = user.username;
    next();
  } catch (error) {
    next(new Error('Invalid token'));
  }
}
