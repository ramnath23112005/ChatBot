export interface User {
  _id: string;
  email: string;
  username: string;
  displayName: string;
  avatar?: string;
  googleId?: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  lastSeen: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Server {
  _id: string;
  name: string;
  icon?: string;
  owner: string;
  members: string[];
  channels: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Channel {
  _id: string;
  name: string;
  type: 'text' | 'voice';
  server: string;
  topic?: string;
  isPrivate: boolean;
  members: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Conversation {
  _id: string;
  participants: string[];
  lastMessage?: Message;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  _id: string;
  content: string;
  sender: User | string;
  channelId?: string;
  conversationId?: string;
  messageType: 'text' | 'image' | 'file' | 'voice' | 'system';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  reactions: MessageReaction[];
  readBy: string[];
  isEdited: boolean;
  isPinned: boolean;
  replyTo?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageReaction {
  emoji: string;
  users: string[];
}

export interface TypingUser {
  userId: string;
  username: string;
  channelId?: string;
  conversationId?: string;
}

export interface CallSignal {
  type: 'offer' | 'answer' | 'ice-candidate';
  sdp?: string;
  candidate?: RTCIceCandidateInit;
  from: string;
  to: string;
  callType: 'video' | 'voice';
}

export interface Notification {
  _id: string;
  user: string;
  type: 'message' | 'call' | 'mention' | 'friend_request';
  title: string;
  body: string;
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: Date;
}

export interface BlockedUser {
  blocker: string;
  blocked: string;
  createdAt: Date;
}

export interface ModerationAction {
  _id: string;
  moderator: string;
  target: string;
  type: 'warn' | 'mute' | 'kick' | 'ban';
  reason: string;
  duration?: number;
  expiresAt?: Date;
  createdAt: Date;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
}

export type SocketEvents = {
  'message:send': { content: string; channelId?: string; conversationId?: string; messageType?: string; fileUrl?: string; fileName?: string; fileSize?: number; replyTo?: string };
  'message:received': Message;
  'message:edit': { messageId: string; content: string };
  'message:delete': { messageId: string; channelId?: string; conversationId?: string };
  'message:react': { messageId: string; emoji: string };
  'typing:start': { channelId?: string; conversationId?: string };
  'typing:stop': { channelId?: string; conversationId?: string };
  'user:online': { userId: string };
  'user:offline': { userId: string };
  'presence:update': { userId: string; status: string };
  'call:offer': CallSignal;
  'call:answer': CallSignal;
  'call:ice-candidate': CallSignal;
  'call:end': { from: string; to: string };
  'notification:new': Notification;
  'channel:create': Channel;
  'channel:delete': { channelId: string };
  'server:member-join': { serverId: string; userId: string };
  'server:member-leave': { serverId: string; userId: string };
};
