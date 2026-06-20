import { getRedis } from '../config/redis';

const USER_STATUS_PREFIX = 'user:status:';
const USER_SOCKET_PREFIX = 'user:socket:';
const TYPING_PREFIX = 'typing:';
const CHANNEL_MESSAGES_PREFIX = 'channel:messages:';

export async function setUserStatus(userId: string, status: string): Promise<void> {
  const redis = getRedis();
  await redis.set(`${USER_STATUS_PREFIX}${userId}`, status);
  await redis.expire(`${USER_STATUS_PREFIX}${userId}`, 86400);
}

export async function getUserStatus(userId: string): Promise<string | null> {
  const redis = getRedis();
  return redis.get(`${USER_STATUS_PREFIX}${userId}`);
}

export async function setUserSocket(userId: string, socketId: string): Promise<void> {
  const redis = getRedis();
  await redis.set(`${USER_SOCKET_PREFIX}${userId}`, socketId);
}

export async function removeUserSocket(userId: string): Promise<void> {
  const redis = getRedis();
  await redis.del(`${USER_SOCKET_PREFIX}${userId}`);
}

export async function getUserSocket(userId: string): Promise<string | null> {
  const redis = getRedis();
  return redis.get(`${USER_SOCKET_PREFIX}${userId}`);
}

export async function setTyping(channelId: string, userId: string): Promise<void> {
  const redis = getRedis();
  const key = `${TYPING_PREFIX}${channelId}`;
  await redis.sadd(key, userId);
  await redis.expire(key, 10);
}

export async function removeTyping(channelId: string, userId: string): Promise<void> {
  const redis = getRedis();
  await redis.srem(`${TYPING_PREFIX}${channelId}`, userId);
}

export async function getTypingUsers(channelId: string): Promise<string[]> {
  const redis = getRedis();
  return redis.smembers(`${TYPING_PREFIX}${channelId}`);
}

export async function cacheChannelMessages(
  channelId: string,
  messages: unknown[]
): Promise<void> {
  const redis = getRedis();
  const key = `${CHANNEL_MESSAGES_PREFIX}${channelId}`;
  await redis.setex(key, 300, JSON.stringify(messages));
}

export async function getCachedChannelMessages(
  channelId: string
): Promise<unknown[] | null> {
  const redis = getRedis();
  const data = await redis.get(`${CHANNEL_MESSAGES_PREFIX}${channelId}`);
  return data ? JSON.parse(data) : null;
}

export async function publishEvent(channel: string, event: string, data: unknown): Promise<void> {
  const redis = getRedis();
  await redis.publish(channel, JSON.stringify({ event, data }));
}
