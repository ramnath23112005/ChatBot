import { Router, Response } from 'express';
import { Server } from '../models/Server';
import { Channel } from '../models/Channel';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const servers = await Server.find({ members: req.userId })
      .populate('owner', 'username displayName avatar')
      .populate('members', 'username displayName avatar status')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: servers });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch servers' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, icon } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ success: false, error: 'Server name required' });
    }

    const server = await Server.create({
      name: name.trim(),
      icon,
      owner: req.userId,
      members: [req.userId],
    });

    const generalChannel = await Channel.create({
      name: 'general',
      type: 'text',
      server: server._id,
      isPrivate: false,
    });

    server.channels.push(generalChannel._id);
    await server.save();

    const populated = await Server.findById(server._id)
      .populate('owner', 'username displayName avatar')
      .populate('members', 'username displayName avatar status');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create server' });
  }
});

router.get('/:serverId', async (req: AuthRequest, res: Response) => {
  try {
    const server = await Server.findOne({
      _id: req.params.serverId,
      members: req.userId,
    })
      .populate('owner', 'username displayName avatar')
      .populate('members', 'username displayName avatar status')
      .populate('channels');

    if (!server) {
      return res.status(404).json({ success: false, error: 'Server not found' });
    }

    res.json({ success: true, data: server });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch server' });
  }
});

router.put('/:serverId', async (req: AuthRequest, res: Response) => {
  try {
    const server = await Server.findOne({ _id: req.params.serverId, owner: req.userId });
    if (!server) {
      return res.status(404).json({ success: false, error: 'Server not found or unauthorized' });
    }

    if (req.body.name) server.name = req.body.name;
    if (req.body.icon !== undefined) server.icon = req.body.icon;
    await server.save();

    res.json({ success: true, data: server });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update server' });
  }
});

router.delete('/:serverId', async (req: AuthRequest, res: Response) => {
  try {
    const server = await Server.findOneAndDelete({
      _id: req.params.serverId,
      owner: req.userId,
    });
    if (!server) {
      return res.status(404).json({ success: false, error: 'Server not found or unauthorized' });
    }

    await Channel.deleteMany({ server: server._id });
    res.json({ success: true, data: { message: 'Server deleted' } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete server' });
  }
});

router.post('/:serverId/members', async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.body;
    const server = await Server.findOne({ _id: req.params.serverId, owner: req.userId });
    if (!server) {
      return res.status(404).json({ success: false, error: 'Server not found or unauthorized' });
    }

    if (server.members.includes(userId)) {
      return res.status(400).json({ success: false, error: 'User already in server' });
    }

    server.members.push(userId);
    await server.save();

    res.json({ success: true, data: server });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to add member' });
  }
});

router.delete('/:serverId/members/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const server = await Server.findOne({ _id: req.params.serverId });
    if (!server) {
      return res.status(404).json({ success: false, error: 'Server not found' });
    }

    if (server.owner.toString() !== req.userId && req.params.userId !== req.userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    server.members = server.members.filter(
      (m) => m.toString() !== req.params.userId
    );
    await server.save();

    res.json({ success: true, data: server });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to remove member' });
  }
});

export default router;
