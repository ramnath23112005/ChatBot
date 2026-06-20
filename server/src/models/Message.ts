import mongoose, { Schema, Document } from 'mongoose';
import mongooseAggregatePaginate from 'mongoose-aggregate-paginate-v2';

export interface IMessage extends Document {
  content: string;
  sender: mongoose.Types.ObjectId;
  channelId?: mongoose.Types.ObjectId;
  conversationId?: mongoose.Types.ObjectId;
  messageType: 'text' | 'image' | 'file' | 'voice' | 'system';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  reactions: { emoji: string; users: mongoose.Types.ObjectId[] }[];
  readBy: mongoose.Types.ObjectId[];
  isEdited: boolean;
  isPinned: boolean;
  replyTo?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    content: { type: String, required: true, maxlength: 4000 },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    channelId: { type: Schema.Types.ObjectId, ref: 'Channel' },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation' },
    messageType: {
      type: String,
      enum: ['text', 'image', 'file', 'voice', 'system'],
      default: 'text',
    },
    fileUrl: { type: String },
    fileName: { type: String },
    fileSize: { type: Number },
    reactions: [
      {
        emoji: { type: String, required: true },
        users: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      },
    ],
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    isEdited: { type: Boolean, default: false },
    isPinned: { type: Boolean, default: false },
    replyTo: { type: Schema.Types.ObjectId, ref: 'Message' },
  },
  { timestamps: true }
);

MessageSchema.plugin(mongooseAggregatePaginate);

MessageSchema.index({ channelId: 1, createdAt: -1 });
MessageSchema.index({ conversationId: 1, createdAt: -1 });
MessageSchema.index({ sender: 1 });
MessageSchema.index({ content: 'text' });
MessageSchema.index({ isPinned: 1, channelId: 1 });

export const Message = mongoose.model<IMessage>('Message', MessageSchema);
