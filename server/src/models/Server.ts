import mongoose, { Schema, Document } from 'mongoose';

export interface IServer extends Document {
  name: string;
  icon?: string;
  owner: mongoose.Types.ObjectId;
  members: mongoose.Types.ObjectId[];
  channels: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ServerSchema = new Schema<IServer>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    icon: { type: String },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    channels: [{ type: Schema.Types.ObjectId, ref: 'Channel' }],
  },
  { timestamps: true }
);

ServerSchema.index({ owner: 1 });
ServerSchema.index({ members: 1 });

export const Server = mongoose.model<IServer>('Server', ServerSchema);
