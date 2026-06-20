import { Message } from '../../models/Message';
import { Conversation } from '../../models/Conversation';
import { Channel } from '../../models/Channel';
import { BlockedUser } from '../../models/BlockedUser';
import { getRedis } from '../../config/redis';
import type { AuthenticatedSocket } from '../middleware';
import type { Server as SocketServer } from 'socket.io';

export function setupMessagingHandlers(
  io: SocketServer,
  socket: AuthenticatedSocket
): void {
  const userId = socket.userId!;

  socket.on('message:send', async (data: {
    content: string;
    channelId?: string;
    conversationId?: string;
    messageType?: string;
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
    replyTo?: string;
  }) => {
    try {
      if (!data.content?.trim() && !data.fileUrl) return;

      const messageData: any = {
        content: data.content?.trim() || '',
        sender: userId,
        messageType: data.messageType || 'text',
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileSize: data.fileSize,
      };

      if (data.channelId) {
        const channel = await Channel.findById(data.channelId);
        if (!channel) return;
        messageData.channelId = data.channelId;
      }

      if (data.conversationId) {
        const conversation = await Conversation.findOne({
          _id: data.conversationId,
          participants: userId,
        });
        if (!conversation) return;

        const blocked = await BlockedUser.findOne({
          blocker: { $in: conversation.participants },
          blocked: userId,
        });
        if (blocked) return;

        messageData.conversationId = data.conversationId;
      }

      if (data.replyTo) {
        messageData.replyTo = data.replyTo;
      }

      const message = await Message.create(messageData);
      const populated = await Message.findById(message._id)
        .populate('sender', 'username displayName avatar')
        .populate('replyTo')
        .lean();

      if (data.channelId) {
        io.to(`channel:${data.channelId}`).emit('message:received', populated);
      }

      if (data.conversationId) {
        await Conversation.findByIdAndUpdate(data.conversationId, {
          lastMessage: message._id,
        });

        const conversation = await Conversation.findById(data.conversationId);
        if (conversation) {
          conversation.participants.forEach((pId) => {
            const pStr = pId.toString();
            if (pStr !== userId) {
              io.to(`user:${pStr}`).emit('message:received', populated);
            }
          });
        }

        io.to(`user:${userId}`).emit('message:received', populated);
      }

      const redis = getRedis();
      if (data.channelId) {
        await redis.del(`channel:messages:${data.channelId}`);
      }
    } catch (error) {
      console.error('Message send error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  socket.on('message:edit', async (data: { messageId: string; content: string }) => {
    try {
      if (!data.content?.trim()) return;

      const message = await Message.findOneAndUpdate(
        { _id: data.messageId, sender: userId },
        { content: data.content.trim(), isEdited: true },
        { new: true }
      ).populate('sender', 'username displayName avatar');

      if (!message) return;

      const channel = message.channelId?.toString();
      const conversation = message.conversationId?.toString();

      if (channel) {
        io.to(`channel:${channel}`).emit('message:edit', message);
      }
      if (conversation) {
        io.to(`user:${userId}`).emit('message:edit', message);
        const conv = await Conversation.findById(conversation);
        if (conv) {
          conv.participants.forEach((pId) => {
            if (pId.toString() !== userId) {
              io.to(`user:${pId}`).emit('message:edit', message);
            }
          });
        }
      }
    } catch (error) {
      console.error('Message edit error:', error);
    }
  });

  socket.on('message:delete', async (data: { messageId: string }) => {
    try {
      const message = await Message.findOneAndDelete({
        _id: data.messageId,
        sender: userId,
      });

      if (!message) return;

      const channel = message.channelId?.toString();
      const conversation = message.conversationId?.toString();
      const deleteData = { messageId: data.messageId };

      if (channel) {
        io.to(`channel:${channel}`).emit('message:delete', deleteData);
      }
      if (conversation) {
        io.to(`user:${userId}`).emit('message:delete', deleteData);
        const conv = await Conversation.findById(conversation);
        if (conv) {
          conv.participants.forEach((pId) => {
            if (pId.toString() !== userId) {
              io.to(`user:${pId}`).emit('message:delete', deleteData);
            }
          });
        }
      }
    } catch (error) {
      console.error('Message delete error:', error);
    }
  });

  socket.on('message:react', async (data: { messageId: string; emoji: string }) => {
    try {
      const message = await Message.findById(data.messageId);
      if (!message) return;

      const existingReaction = message.reactions.find((r) => r.emoji === data.emoji);
      if (existingReaction) {
        const userIdx = existingReaction.users.indexOf(userId as any);
        if (userIdx > -1) {
          existingReaction.users.splice(userIdx, 1);
          if (existingReaction.users.length === 0) {
            message.reactions = message.reactions.filter((r) => r.emoji !== data.emoji);
          }
        } else {
          existingReaction.users.push(userId as any);
        }
      } else {
        message.reactions.push({ emoji: data.emoji, users: [userId as any] });
      }

      await message.save();

      const channel = message.channelId?.toString();
      const conversation = message.conversationId?.toString();

      const emitData = { messageId: data.messageId, reactions: message.reactions };
      if (channel) io.to(`channel:${channel}`).emit('message:react', emitData);
      if (conversation) {
        io.to(`user:${userId}`).emit('message:react', emitData);
        const conv = await Conversation.findById(conversation);
        if (conv) {
          conv.participants.forEach((pId) => {
            if (pId.toString() !== userId) {
              io.to(`user:${pId}`).emit('message:react', emitData);
            }
          });
        }
      }
    } catch (error) {
      console.error('Reaction error:', error);
    }
  });

  socket.on('message:read', async (data: { messageId: string }) => {
    try {
      const message = await Message.findById(data.messageId);
      if (!message) return;

      if (!message.readBy.includes(userId as any)) {
        message.readBy.push(userId as any);
        await message.save();
      }
    } catch (error) {
      console.error('Read receipt error:', error);
    }
  });
}
