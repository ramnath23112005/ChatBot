import mongoose, { Schema, Document } from 'mongoose';

export interface IChannel extends Document {
  name: string;
  type: 'text' | 'voice';
  server: mongoose.Types.ObjectId;
  topic?: string;
  isPrivate: boolean;
  members: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ChannelSchema = new Schema<IChannel>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, enum: ['text', 'voice'], default: 'text' },
    server: { type: Schema.Types.ObjectId, ref: 'Server', required: true },
    topic: { type: String, maxlength: 500 },
    isPrivate: { type: Boolean, default: false },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

ChannelSchema.index({ server: 1, name: 1 }, { unique: true });

export const Channel = mongoose.model<IChannel>('Channel', ChannelSchema);
