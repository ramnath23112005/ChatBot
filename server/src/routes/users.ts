import { Router, Response } from 'express';
import { User } from '../models/User';
import { BlockedUser } from '../models/BlockedUser';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/search', async (req: AuthRequest, res: Response) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string' || q.length < 2) {
      return res.status(400).json({ success: false, error: 'Query must be at least 2 characters' });
    }

    const users = await User.find({
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { displayName: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ],
      _id: { $ne: req.userId },
    })
      .select('username displayName avatar status lastSeen')
      .limit(20);

    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Search failed' });
  }
});

router.get('/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.params.userId)
      .select('username displayName avatar status lastSeen');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch user' });
  }
});

router.put('/profile', async (req: AuthRequest, res: Response) => {
  try {
    const { displayName, username, avatar } = req.body;
    const updates: any = {};
    if (displayName) updates.displayName = displayName;
    if (username) updates.username = username;
    if (avatar !== undefined) updates.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.userId, updates, { new: true })
      .select('-password');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Username already taken' });
    }
    res.status(500).json({ success: false, error: 'Failed to update profile' });
  }
});

router.post('/block', async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.body;
    if (!userId || userId === req.userId) {
      return res.status(400).json({ success: false, error: 'Invalid user ID' });
    }

    const existing = await BlockedUser.findOne({ blocker: req.userId, blocked: userId });
    if (existing) {
      await BlockedUser.deleteOne({ _id: existing._id });
      return res.json({ success: true, data: { blocked: false } });
    }

    await BlockedUser.create({ blocker: req.userId, blocked: userId });
    res.json({ success: true, data: { blocked: true } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to toggle block' });
  }
});

router.get('/blocked/list', async (req: AuthRequest, res: Response) => {
  try {
    const blocked = await BlockedUser.find({ blocker: req.userId })
      .populate('blocked', 'username displayName avatar')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: blocked });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch blocked users' });
  }
});

export default router;
