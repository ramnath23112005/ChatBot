import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useChatStore } from '../../utils/store';
import { useSocket } from '../../contexts/SocketContext';
import api from '../../utils/api';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import ChatHeader from './ChatHeader';
import { getSocket } from '../../utils/socket';
import type { Message } from '@shared/types';

export default function ChatView() {
  const { channelId, conversationId } = useParams();
  const messages = useChatStore((s) => s.messages);
  const setMessages = useChatStore((s) => s.setMessages);
  const addMessage = useChatStore((s) => s.addMessage);
  const updateMessage = useChatStore((s) => s.updateMessage);
  const removeMessage = useChatStore((s) => s.removeMessage);
  const activeChannel = useChatStore((s) => s.activeChannel);
  const setActiveChannel = useChatStore((s) => s.setActiveChannel);
  const activeConversation = useChatStore((s) => s.activeConversation);
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);
  const user = useChatStore((s) => s.user);
  const typingUsers = useChatStore((s) => s.typingUsers);
  const { socket } = useSocket();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [replyTo, setReplyTo] = useState<Message | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!channelId && !conversationId) return;
    setLoading(true);
    setMessages([]);
    setPage(1);
    setHasMore(true);

    const endpoint = channelId
      ? `/messages/channel/${channelId}`
      : `/messages/conversation/${conversationId}`;

    api.get(endpoint).then(({ data }) => {
      if (data.success) {
        setMessages(data.data);
        setHasMore(data.pagination?.hasMore ?? false);
      }
      setLoading(false);
      setTimeout(scrollToBottom, 100);
    });
  }, [channelId, conversationId, setMessages, scrollToBottom]);

  useEffect(() => {
    if (socket) {
      const onMessage = (msg: Message) => {
        const matchesChannel = channelId && msg.channelId === channelId;
        const matchesConversation = conversationId && msg.conversationId === conversationId;
        if (matchesChannel || matchesConversation) {
          addMessage(msg);
          setTimeout(scrollToBottom, 50);
        }
      };

      socket.on('message:received', onMessage);
      return () => { socket.off('message:received', onMessage); };
    }
  }, [socket, channelId, conversationId, addMessage, scrollToBottom]);

  const handleSend = useCallback((content: string, fileData?: any) => {
    const socket = getSocket();
    if (!socket) return;

    const payload: any = { content };
    if (fileData) {
      payload.fileUrl = fileData.url;
      payload.fileName = fileData.fileName;
      payload.fileSize = fileData.fileSize;
      payload.messageType = fileData.mimeType?.startsWith('image/') ? 'image' : 'file';
    }
    if (replyTo) payload.replyTo = replyTo._id;
    if (channelId) payload.channelId = channelId;
    if (conversationId) payload.conversationId = conversationId;

    socket.emit('message:send', payload);
    setReplyTo(null);
  }, [channelId, conversationId, replyTo]);

  const handleEdit = useCallback((messageId: string, content: string) => {
    const socket = getSocket();
    if (socket) socket.emit('message:edit', { messageId, content });
  }, []);

  const handleDelete = useCallback((messageId: string) => {
    const socket = getSocket();
    if (socket) socket.emit('message:delete', { messageId });
  }, []);

  const handleReact = useCallback((messageId: string, emoji: string) => {
    const socket = getSocket();
    if (socket) socket.emit('message:react', { messageId, emoji });
  }, []);

  const handleLoadMore = async () => {
    if (!hasMore || loading) return;
    const nextPage = page + 1;
    const endpoint = channelId
      ? `/messages/channel/${channelId}?page=${nextPage}`
      : `/messages/conversation/${conversationId}?page=${nextPage}`;

    try {
      const { data } = await api.get(endpoint);
      if (data.success) {
        setMessages([...data.data, ...messages]);
        setPage(nextPage);
        setHasMore(data.pagination?.hasMore ?? false);
      }
    } catch (err) {
      console.error('Failed to load more messages:', err);
    }
  };

  const currentTyping = typingUsers.get(channelId || conversationId || 'default') || [];
  const otherTyping = currentTyping.filter((t) => t.userId !== user?._id);

  if (!channelId && !conversationId) {
    return (
      <div className="flex-1 flex items-center justify-center text-discord-400">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Welcome!</h2>
          <p>Select a conversation to start chatting</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <ChatHeader />
      <div className="flex-1 overflow-y-auto scrollbar-thin px-4">
        {hasMore && (
          <div className="text-center py-4">
            <button
              onClick={handleLoadMore}
              className="text-sm text-primary-400 hover:text-primary-300 transition-colors"
            >
              Load more messages
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500" />
          </div>
        ) : (
          <div className="py-4 space-y-0.5">
            {messages.map((msg, idx) => {
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const showAuthor = !prevMsg || prevMsg.sender !== msg.sender;
              const isSameAuthor = prevMsg && prevMsg.sender === msg.sender;
              const timeDiff = isSameAuthor && prevMsg
                ? new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime()
                : Infinity;
              const showGrouped = isSameAuthor && timeDiff < 300000;

              return (
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  showAuthor={!showGrouped}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onReact={handleReact}
                  onReply={setReplyTo}
                  isOwn={msg.sender === user?._id || (typeof msg.sender === 'object' && (msg.sender as any)._id === user?._id)}
                />
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}

        {otherTyping.length > 0 && (
          <div className="text-sm text-discord-400 pb-2">
            {otherTyping.map((t) => t.username).join(', ')}
            {otherTyping.length === 1 ? ' is' : ' are'} typing...
          </div>
        )}
      </div>

      <MessageInput
        onSend={handleSend}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
      />
    </div>
  );
}
