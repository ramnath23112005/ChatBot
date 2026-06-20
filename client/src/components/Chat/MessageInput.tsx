import { useState, useRef, useCallback } from 'react';
import { getSocket } from '../../utils/socket';
import { useChatStore } from '../../utils/store';
import api from '../../utils/api';
import { useDropzone } from 'react-dropzone';
import { Send, Paperclip, Mic, X, Image, FileText } from 'lucide-react';
import type { Message } from '@shared/types';

interface MessageInputProps {
  onSend: (content: string, fileData?: any) => void;
  replyTo: Message | null;
  onCancelReply: () => void;
}

export default function MessageInput({ onSend, replyTo, onCancelReply }: MessageInputProps) {
  const [content, setContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<any>(null);
  const inputRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const activeChannel = useChatStore((s) => s.activeChannel);
  const activeConversation = useChatStore((s) => s.activeConversation);

  const handleTyping = useCallback(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.emit('typing:start', {
      channelId: activeChannel?._id,
      conversationId: activeConversation?._id,
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', {
        channelId: activeChannel?._id,
        conversationId: activeConversation?._id,
      });
    }, 2000);
  }, [activeChannel?._id, activeConversation?._id]);

  const handleSend = () => {
    if (!content.trim() && !uploadedFile) return;
    onSend(content, uploadedFile);
    setContent('');
    setUploadedFile(null);

    const socket = getSocket();
    if (socket) {
      socket.emit('typing:stop', {
        channelId: activeChannel?._id,
        conversationId: activeConversation?._id,
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.success) {
        setUploadedFile(data.data);
        if (file.type.startsWith('image/')) {
          onSend('', { ...data.data, mimeType: file.type });
        }
      }
    } catch (err) {
      console.error('Upload failed:', err);
    }
    setUploading(false);
  }, [onSend]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    maxSize: 10485760,
    noClick: true,
    noKeyboard: true,
  });

  return (
    <div {...getRootProps()} className="px-4 pb-4 pt-2 bg-discord-800">
      {isDragActive && (
        <div className="absolute inset-0 bg-primary-500/10 border-2 border-dashed border-primary-500 rounded-lg flex items-center justify-center z-10">
          <p className="text-primary-400 font-medium">Drop files here</p>
        </div>
      )}

      {replyTo && (
        <div className="flex items-center gap-2 mb-2 p-2 bg-discord-700 rounded-lg border-l-4 border-primary-500">
          <Reply size={14} className="text-discord-400" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-primary-400 font-medium">
              Replying to {typeof replyTo.sender === 'object' ? (replyTo.sender as any).displayName : 'message'}
            </p>
            <p className="text-sm text-discord-300 truncate">{replyTo.content}</p>
          </div>
          <button onClick={onCancelReply} className="text-discord-400 hover:text-white transition-colors">
            <X size={14} />
          </button>
        </div>
      )}

      {uploadedFile && (
        <div className="flex items-center gap-2 mb-2 p-2 bg-discord-700 rounded-lg">
          {uploadedFile.mimeType?.startsWith('image/') ? (
            <Image size={16} className="text-green-400" />
          ) : (
            <FileText size={16} className="text-blue-400" />
          )}
          <span className="text-sm text-discord-300 truncate flex-1">{uploadedFile.fileName}</span>
          <button onClick={() => setUploadedFile(null)} className="text-discord-400 hover:text-white transition-colors">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2 bg-discord-700 rounded-lg px-3 py-2">
        <button className="p-1 text-discord-400 hover:text-white transition-colors flex-shrink-0">
          <Paperclip size={18} />
        </button>
        <input {...getInputProps()} />

        <div
          ref={inputRef}
          contentEditable
          role="textbox"
          data-placeholder={`Message ${activeChannel ? `#${activeChannel.name}` : ''}`}
          className="flex-1 bg-transparent text-white text-sm outline-none max-h-32 overflow-y-auto min-h-[24px] whitespace-pre-wrap"
          onInput={(e) => {
            setContent(e.currentTarget.textContent || '');
            handleTyping();
          }}
          onKeyDown={handleKeyDown}
          suppressContentEditableWarning
        />

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            className="p-1 text-discord-400 hover:text-white transition-colors"
            title="Voice message"
          >
            <Mic size={18} />
          </button>
          <button
            onClick={handleSend}
            disabled={!content.trim() && !uploadedFile}
            className="p-1 text-primary-400 hover:text-primary-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      {uploading && (
        <div className="mt-2 text-xs text-discord-400">Uploading...</div>
      )}
    </div>
  );
}

function Reply(props: any) {
  return <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>;
}
