import { Router, Response } from 'express';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';
import { Conversation } from '../models/Conversation';
import { Server } from '../models/Server';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/channel/:channelId', async (req: AuthRequest, res: Response) => {
  try {
    const { channelId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    const channel = await Channel.findById(channelId);
    if (!channel) {
      return res.status(404).json({ success: false, error: 'Channel not found' });
    }

    const server = await Server.findOne({
      _id: channel.server,
      members: req.userId,
    });
    if (!server) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const skip = (page - 1) * limit;
    const [messages, total] = await Promise.all([
      Message.find({ channelId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'username displayName avatar')
        .populate('replyTo')
        .lean(),
      Message.countDocuments({ channelId }),
    ]);

    res.json({
      success: true,
      data: messages.reverse(),
      pagination: { page, limit, total, hasMore: skip + messages.length < total },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch messages' });
  }
});

router.get('/conversation/:conversationId', async (req: AuthRequest, res: Response) => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.userId,
    });
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    const skip = (page - 1) * limit;
    const [messages, total] = await Promise.all([
      Message.find({ conversationId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'username displayName avatar')
        .populate('replyTo')
        .lean(),
      Message.countDocuments({ conversationId }),
    ]);

    res.json({
      success: true,
      data: messages.reverse(),
      pagination: { page, limit, total, hasMore: skip + messages.length < total },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch messages' });
  }
});

router.put('/:messageId', async (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) {
      return res.status(400).json({ success: false, error: 'Content required' });
    }

    const message = await Message.findOneAndUpdate(
      { _id: req.params.messageId, sender: req.userId },
      { content: content.trim(), isEdited: true },
      { new: true }
    ).populate('sender', 'username displayName avatar');

    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found or unauthorized' });
    }

    res.json({ success: true, data: message });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to edit message' });
  }
});

router.delete('/:messageId', async (req: AuthRequest, res: Response) => {
  try {
    const message = await Message.findOneAndDelete({
      _id: req.params.messageId,
      sender: req.userId,
    });

    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found or unauthorized' });
    }

    res.json({ success: true, data: { message: 'Message deleted' } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete message' });
  }
});

router.post('/:messageId/react', async (req: AuthRequest, res: Response) => {
  try {
    const { emoji } = req.body;
    if (!emoji) {
      return res.status(400).json({ success: false, error: 'Emoji required' });
    }

    const message = await Message.findById(req.params.messageId);
    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    const existingReaction = message.reactions.find((r) => r.emoji === emoji);
    if (existingReaction) {
      const userIndex = existingReaction.users.indexOf(req.userId as any);
      if (userIndex > -1) {
        existingReaction.users.splice(userIndex, 1);
        if (existingReaction.users.length === 0) {
          message.reactions = message.reactions.filter((r) => r.emoji !== emoji);
        }
      } else {
        existingReaction.users.push(req.userId as any);
      }
    } else {
      message.reactions.push({ emoji, users: [req.userId as any] });
    }

    await message.save();
    res.json({ success: true, data: message });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to react' });
  }
});

router.post('/:messageId/pin', async (req: AuthRequest, res: Response) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    const channel = await Channel.findById(message.channelId);
    if (!channel) {
      return res.status(404).json({ success: false, error: 'Channel not found' });
    }

    const server = await Server.findOne({ _id: channel.server, owner: req.userId });
    if (!server) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    message.isPinned = !message.isPinned;
    await message.save();

    res.json({ success: true, data: message });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to toggle pin' });
  }
});

router.get('/search', async (req: AuthRequest, res: Response) => {
  try {
    const { q, channelId } = req.query;
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ success: false, error: 'Search query required' });
    }

    const query: any = {
      $text: { $search: q },
    };

    if (channelId && typeof channelId === 'string') {
      query.channelId = channelId;
      const channel = await Channel.findById(channelId);
      if (channel) {
        const server = await Server.findOne({
          _id: channel.server,
          members: req.userId,
        });
        if (!server) {
          return res.status(403).json({ success: false, error: 'Access denied' });
        }
      }
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('sender', 'username displayName avatar')
      .lean();

    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Search failed' });
  }
});

export default router;
