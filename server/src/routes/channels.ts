import { Router, Response } from 'express';
import { Channel } from '../models/Channel';
import { Server } from '../models/Server';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/server/:serverId', async (req: AuthRequest, res: Response) => {
  try {
    const server = await Server.findOne({
      _id: req.params.serverId,
      members: req.userId,
    });
    if (!server) {
      return res.status(404).json({ success: false, error: 'Server not found' });
    }

    const channels = await Channel.find({ server: req.params.serverId }).sort({ name: 1 });
    res.json({ success: true, data: channels });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch channels' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, type, serverId, topic, isPrivate } = req.body;
    if (!name?.trim() || !serverId) {
      return res.status(400).json({ success: false, error: 'Name and server required' });
    }

    const server = await Server.findOne({ _id: serverId, owner: req.userId });
    if (!server) {
      return res.status(404).json({ success: false, error: 'Server not found or unauthorized' });
    }

    const channel = await Channel.create({
      name: name.trim(),
      type: type || 'text',
      server: serverId,
      topic,
      isPrivate: isPrivate || false,
      members: isPrivate ? [req.userId] : [],
    });

    server.channels.push(channel._id);
    await server.save();

    res.status(201).json({ success: true, data: channel });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Channel name already exists' });
    }
    res.status(500).json({ success: false, error: 'Failed to create channel' });
  }
});

router.put('/:channelId', async (req: AuthRequest, res: Response) => {
  try {
    const channel = await Channel.findById(req.params.channelId);
    if (!channel) {
      return res.status(404).json({ success: false, error: 'Channel not found' });
    }

    const server = await Server.findOne({ _id: channel.server, owner: req.userId });
    if (!server) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    if (req.body.name) channel.name = req.body.name;
    if (req.body.topic !== undefined) channel.topic = req.body.topic;
    await channel.save();

    res.json({ success: true, data: channel });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update channel' });
  }
});

router.delete('/:channelId', async (req: AuthRequest, res: Response) => {
  try {
    const channel = await Channel.findById(req.params.channelId);
    if (!channel) {
      return res.status(404).json({ success: false, error: 'Channel not found' });
    }

    const server = await Server.findOne({ _id: channel.server, owner: req.userId });
    if (!server) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    server.channels = server.channels.filter((c) => c.toString() !== channel._id.toString());
    await server.save();
    await Channel.findByIdAndDelete(channel._id);

    res.json({ success: true, data: { message: 'Channel deleted' } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete channel' });
  }
});

export default router;
