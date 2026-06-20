import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { User } from '../src/models/User';
import { signToken, verifyToken } from '../src/utils/jwt';

const TEST_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-test';

describe('Auth', () => {
  beforeAll(async () => {
    await mongoose.connect(TEST_URI);
  });

  afterAll(async () => {
    await User.deleteMany({});
    await mongoose.disconnect();
  });

  it('should create a user', async () => {
    const user = await User.create({
      email: 'test@test.com',
      username: 'testuser',
      displayName: 'Test User',
    });
    expect(user).toBeDefined();
    expect(user.email).toBe('test@test.com');
  });

  it('should sign and verify JWT', () => {
    const token = signToken({ userId: '123', email: 'test@test.com' });
    expect(token).toBeDefined();

    const decoded = verifyToken(token);
    expect(decoded.userId).toBe('123');
    expect(decoded.email).toBe('test@test.com');
  });

  it('should fail with invalid token', () => {
    expect(() => verifyToken('invalid-token')).toThrow();
  });
});
