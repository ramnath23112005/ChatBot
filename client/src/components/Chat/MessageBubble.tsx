import { useState } from 'react';
import { format } from 'date-fns';
import Avatar from '../UI/Avatar';
import { useChatStore } from '../../utils/store';
import { MoreHorizontal, Edit3, Trash2, Pin, Reply, SmilePlus, FileText, Play, MessageSquare } from 'lucide-react';
import type { Message } from '@shared/types';

interface MessageBubbleProps {
  message: Message;
  showAuthor: boolean;
  onEdit: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  onReact: (id: string, emoji: string) => void;
  onReply: (msg: Message) => void;
  isOwn: boolean;
}

const EMOJI_LIST = ['👍', '❤️', '😂', '🎉', '😢', '🔥'];

export default function MessageBubble({ message, showAuthor, onEdit, onDelete, onReact, onReply, isOwn }: MessageBubbleProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);

  const sender = typeof message.sender === 'object' ? message.sender : null;
  const senderName = sender?.displayName || sender?.username || 'Unknown';
  const senderAvatar = sender?.avatar;
  const isImage = message.messageType === 'image';
  const isFile = message.messageType === 'file';
  const isVoice = message.messageType === 'voice';

  const handleSaveEdit = () => {
    if (editContent.trim() && editContent !== message.content) {
      onEdit(message._id, editContent.trim());
    }
    setIsEditing(false);
  };

  const handleEmojiClick = (emoji: string) => {
    onReact(message._id, emoji);
    setShowMenu(false);
  };

  const messageDate = new Date(message.createdAt);
  const timeStr = format(messageDate, 'h:mm a');
  const fullDateStr = format(messageDate, 'MMM d, yyyy h:mm a');

  return (
    <div
      className={`group flex gap-3 px-4 py-1 hover:bg-discord-700/30 rounded ${!showAuthor ? 'ml-12' : ''}`}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
    >
      {showAuthor && (
        <div className="flex-shrink-0 mt-0.5">
          <Avatar src={senderAvatar} name={senderName} size="sm" />
        </div>
      )}

      <div className="flex-1 min-w-0">
        {showAuthor && (
          <div className="flex items-baseline gap-2 mb-0.5">
            <span className="text-sm font-medium text-white hover:underline cursor-pointer">
              {senderName}
            </span>
            <span className="text-xs text-discord-400" title={fullDateStr}>
              {timeStr}
            </span>
          </div>
        )}

        {isEditing ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="flex-1 px-2 py-1 bg-discord-700 border border-discord-600 rounded text-white text-sm focus:outline-none focus:border-primary-500"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveEdit();
                if (e.key === 'Escape') setIsEditing(false);
              }}
            />
            <button onClick={handleSaveEdit} className="text-xs text-primary-400 hover:text-primary-300">Save</button>
            <button onClick={() => setIsEditing(false)} className="text-xs text-discord-400 hover:text-discord-300">Esc</button>
          </div>
        ) : (
          <div>
            {message.replyTo && (
              <div className="flex items-center gap-2 mb-1 p-1.5 bg-discord-700/50 rounded text-xs text-discord-300 border-l-2 border-discord-500">
                <Reply size={12} />
                <span className="truncate">
                  {typeof message.replyTo === 'object' ? (message.replyTo as any).content?.slice(0, 80) : 'Reply'}
                </span>
              </div>
            )}

            {isImage ? (
              <img
                src={message.fileUrl}
                alt={message.fileName || 'Image'}
                className="max-w-xs max-h-60 rounded-lg object-cover cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => window.open(message.fileUrl, '_blank')}
              />
            ) : isVoice ? (
              <div className="flex items-center gap-2 p-2 bg-discord-700/50 rounded-lg">
                <button className="p-2 bg-primary-500 rounded-full text-white hover:bg-primary-600 transition-colors">
                  <Play size={14} />
                </button>
                <div className="flex-1 h-2 bg-discord-600 rounded-full">
                  <div className="w-0 h-full bg-primary-500 rounded-full" />
                </div>
                <span className="text-xs text-discord-400">Voice message</span>
              </div>
            ) : isFile ? (
              <a
                href={message.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 bg-discord-700/50 rounded-lg hover:bg-discord-700 transition-colors text-discord-300"
              >
                <FileText size={16} />
                <span className="text-sm truncate">{message.fileName || 'File'}</span>
                {message.fileSize && (
                  <span className="text-xs text-discord-400">
                    {(message.fileSize / 1024).toFixed(1)} KB
                  </span>
                )}
              </a>
            ) : (
              <p className="text-sm text-gray-100 whitespace-pre-wrap break-words">
                {message.content}
              </p>
            )}

            {message.isEdited && (
              <span className="text-xs text-discord-400 ml-1">(edited)</span>
            )}

            {message.reactions.length > 0 && (
              <div className="flex gap-1 mt-1">
                {message.reactions.map((reaction) => (
                  <button
                    key={reaction.emoji}
                    onClick={() => onReact(message._id, reaction.emoji)}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-xs transition-colors ${
                      reaction.users.includes(useChatStore.getState().user?._id || '')
                        ? 'bg-primary-500/20 text-primary-300'
                        : 'bg-discord-700/50 text-discord-300 hover:bg-discord-700'
                    }`}
                  >
                    <span>{reaction.emoji}</span>
                    <span>{reaction.users.length}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showMenu && !isEditing && (
        <div className="flex items-center gap-0.5 bg-discord-700 border border-discord-600 rounded-lg shadow-lg absolute right-4 -mt-2">
          <button
            onClick={() => onReply(message)}
            className="p-1.5 text-discord-300 hover:text-white hover:bg-discord-600 rounded transition-colors"
            title="Reply"
          >
            <Reply size={14} />
          </button>
          <button
            onClick={() => {
              setShowMenu(true);
              const picker = document.createElement('div');
              picker.className = 'absolute bottom-full right-0';
            }}
            className="p-1.5 text-discord-300 hover:text-white hover:bg-discord-600 rounded transition-colors"
            title="React"
          >
            <SmilePlus size={14} />
          </button>
          {isOwn && (
            <button
              onClick={() => { setIsEditing(true); setEditContent(message.content); }}
              className="p-1.5 text-discord-300 hover:text-white hover:bg-discord-600 rounded transition-colors"
              title="Edit"
            >
              <Edit3 size={14} />
            </button>
          )}
          {isOwn && (
            <button
              onClick={() => { if (confirm('Delete this message?')) onDelete(message._id); }}
              className="p-1.5 text-discord-300 hover:text-red-400 hover:bg-discord-600 rounded transition-colors"
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          )}
          <button
            className="p-1.5 text-discord-300 hover:text-white hover:bg-discord-600 rounded transition-colors"
            title="Pin"
          >
            <Pin size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
