import { Router, Request, Response } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { User } from '../models/User';
import { signToken } from '../utils/jwt';
import { env } from '../config/env';
import type { AuthRequest } from '../middleware/auth';

const router = Router();

passport.use(
  new GoogleStrategy(
    {
      clientID: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      callbackURL: env.GOOGLE_CALLBACK_URL,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        let user = await User.findOne({ googleId: profile.id });
        if (!user) {
          const email = profile.emails?.[0]?.value;
          const existingUser = await User.findOne({ email });
          if (existingUser) {
            existingUser.googleId = profile.id;
            existingUser.avatar = existingUser.avatar || profile.photos?.[0]?.value;
            await existingUser.save();
            return done(null, existingUser);
          }

          user = await User.create({
            email: email || `${profile.id}@google-oauth.com`,
            username: `user_${profile.id.slice(0, 8)}`,
            displayName: profile.displayName,
            googleId: profile.id,
            avatar: profile.photos?.[0]?.value,
            isVerified: true,
          });
        }
        return done(null, user);
      } catch (error) {
        return done(error as Error);
      }
    }
  )
);

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${env.CLIENT_URL}/login` }),
  (req: Request, res: Response) => {
    const user = req.user as any;
    const token = signToken({ userId: user._id.toString(), email: user.email });
    res.redirect(`${env.CLIENT_URL}/auth/callback?token=${token}`);
  }
);

router.post('/verify', async (req: AuthRequest, res: Response) => {
  try {
    const { token: authToken } = req.body;
    if (!authToken) {
      return res.status(400).json({ success: false, error: 'Token required' });
    }

    const { verifyToken } = await import('../utils/jwt');
    const decoded = verifyToken(authToken);
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, data: { user, token: authToken } });
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
});

router.get('/me', async (req: AuthRequest, res: Response) => {
  try {
    const { authenticate } = await import('../middleware/auth');
    await authenticate(req, res, async () => {
      const user = await User.findById(req.userId).select('-password');
      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }
      res.json({ success: true, data: user });
    });
  } catch (error) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
  }
});

export default router;
