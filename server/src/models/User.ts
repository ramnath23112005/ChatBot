import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  username: string;
  displayName: string;
  avatar?: string;
  googleId?: string;
  password?: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  lastSeen: Date;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    displayName: { type: String, required: true, trim: true },
    avatar: { type: String },
    googleId: { type: String, sparse: true, unique: true },
    password: { type: String },
    status: { type: String, enum: ['online', 'idle', 'dnd', 'offline'], default: 'offline' },
    lastSeen: { type: Date, default: Date.now },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

UserSchema.index({ email: 1 });
UserSchema.index({ username: 1 });
UserSchema.index({ googleId: 1 });
UserSchema.index({ status: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);
