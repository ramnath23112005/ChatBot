import React, { createContext, useContext, useEffect } from 'react';
import { getSocket } from '../utils/socket';
import { useChatStore } from '../utils/store';
import { useAuth } from './AuthContext';
import type { Message } from '@shared/types';
import type { Socket } from 'socket.io-client';

interface SocketContextType {
  socket: Socket | null;
}

const SocketContext = createContext<SocketContextType>({ socket: null });

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const addMessage = useChatStore((s) => s.addMessage);
  const updateMessage = useChatStore((s) => s.updateMessage);
  const removeMessage = useChatStore((s) => s.removeMessage);
  const addOnlineUser = useChatStore((s) => s.addOnlineUser);
  const removeOnlineUser = useChatStore((s) => s.removeOnlineUser);
  const setTypingUsers = useChatStore((s) => s.setTypingUsers);

  useEffect(() => {
    if (!token) return;
    const socket = getSocket();

    socket.on('message:received', (message: Message) => {
      addMessage(message);
    });

    socket.on('message:edit', (message: Message) => {
      updateMessage(message._id, { content: message.content, isEdited: true });
    });

    socket.on('message:delete', (data: { messageId: string }) => {
      removeMessage(data.messageId);
    });

    socket.on('message:react', (data: { messageId: string; reactions: any[] }) => {
      updateMessage(data.messageId, { reactions: data.reactions as any });
    });

    socket.on('typing:start', (data: { userId: string; username: string; channelId?: string; conversationId?: string }) => {
      const key = data.channelId || data.conversationId || 'default';
      setTypingUsers(key, [{ userId: data.userId, username: data.username }]);
    });

    socket.on('typing:stop', (data: { userId: string; channelId?: string; conversationId?: string }) => {
      const key = data.channelId || data.conversationId || 'default';
      setTypingUsers(key, []);
    });

    socket.on('presence:update', (data: { userId: string; status: string }) => {
      if (data.status === 'online') addOnlineUser(data.userId);
      else if (data.status === 'offline') removeOnlineUser(data.userId);
    });

    return () => {
      socket.off('message:received');
      socket.off('message:edit');
      socket.off('message:delete');
      socket.off('message:react');
      socket.off('typing:start');
      socket.off('typing:stop');
      socket.off('presence:update');
    };
  }, [token, addMessage, updateMessage, removeMessage, addOnlineUser, removeOnlineUser, setTypingUsers]);

  const socket = token ? getSocket() : null;

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
