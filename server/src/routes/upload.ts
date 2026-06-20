import { Router, Response } from 'express';
import { upload } from '../middleware/upload';
import { authenticate, AuthRequest } from '../middleware/auth';
import { isImageFile } from '../utils/helpers';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env';

const router = Router();

router.use(authenticate);

if (!fs.existsSync(env.UPLOAD_DIR)) {
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
}

router.post('/', upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    let fileUrl = `/uploads/${req.file.filename}`;
    let thumbnailUrl: string | undefined;

    if (isImageFile(req.file.mimetype)) {
      const thumbnailName = `thumb_${req.file.filename}`;
      const thumbnailPath = path.join(env.UPLOAD_DIR, thumbnailName);

      await sharp(req.file.path)
        .resize(300, 300, { fit: 'inside', withoutEnlargement: true })
        .toFile(thumbnailPath);

      thumbnailUrl = `/uploads/${thumbnailName}`;
    }

    res.json({
      success: true,
      data: {
        url: fileUrl,
        thumbnailUrl,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Upload failed' });
  }
});

router.post('/voice', upload.single('audio'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No audio file uploaded' });
    }

    res.json({
      success: true,
      data: {
        url: `/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        duration: req.body.duration || 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Voice upload failed' });
  }
});

export default router;
