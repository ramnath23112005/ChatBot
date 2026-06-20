import { Router, Response } from 'express';
import { Conversation } from '../models/Conversation';
import { User } from '../models/User';
import { BlockedUser } from '../models/BlockedUser';
import { authenticate, AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const conversations = await Conversation.find({ participants: req.userId })
      .populate('participants', 'username displayName avatar status lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'username displayName' },
      })
      .sort({ updatedAt: -1 });

    res.json({ success: true, data: conversations });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch conversations' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { participantId } = req.body;
    if (!participantId) {
      return res.status(400).json({ success: false, error: 'Participant ID required' });
    }

    const participant = await User.findById(participantId);
    if (!participant) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const isBlocked = await BlockedUser.findOne({
      $or: [
        { blocker: req.userId, blocked: participantId },
        { blocker: participantId, blocked: req.userId },
      ],
    });
    if (isBlocked) {
      return res.status(403).json({ success: false, error: 'Cannot start conversation' });
    }

    const existingConversation = await Conversation.findOne({
      participants: { $all: [req.userId, participantId], $size: 2 },
    }).populate('participants', 'username displayName avatar status lastSeen');

    if (existingConversation) {
      return res.json({ success: true, data: existingConversation });
    }

    const conversation = await Conversation.create({
      participants: [req.userId, participantId],
    });

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'username displayName avatar status lastSeen');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create conversation' });
  }
});

router.get('/unread', async (req: AuthRequest, res: Response) => {
  try {
    const { Message } = await import('../models/Message');
    const conversations = await Conversation.find({ participants: req.userId });

    const unreadCounts = await Promise.all(
      conversations.map(async (conv) => {
        const count = await Message.countDocuments({
          conversationId: conv._id,
          sender: { $ne: req.userId },
          readBy: { $ne: req.userId },
        });
        return { conversationId: conv._id, count };
      })
    );

    res.json({ success: true, data: unreadCounts.filter((u) => u.count > 0) });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch unread counts' });
  }
});

export default router;
