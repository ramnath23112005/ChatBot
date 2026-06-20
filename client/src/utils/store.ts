import { create } from 'zustand';
import type { User, Server, Channel, Message, Conversation } from '@shared/types';

interface ChatState {
  user: User | null;
  servers: Server[];
  activeServer: Server | null;
  activeChannel: Channel | null;
  channels: Channel[];
  messages: Message[];
  conversations: Conversation[];
  activeConversation: Conversation | null;
  typingUsers: Map<string, { userId: string; username: string }[]>;
  onlineUsers: Set<string>;
  setUser: (user: User | null) => void;
  setServers: (servers: Server[]) => void;
  setActiveServer: (server: Server | null) => void;
  setChannels: (channels: Channel[]) => void;
  setActiveChannel: (channel: Channel | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateMessage: (messageId: string, updates: Partial<Message>) => void;
  removeMessage: (messageId: string) => void;
  setConversations: (conversations: Conversation[]) => void;
  setActiveConversation: (conversation: Conversation | null) => void;
  addConversation: (conversation: Conversation) => void;
  setTypingUsers: (key: string, users: { userId: string; username: string }[]) => void;
  setOnlineUsers: (users: Set<string>) => void;
  addOnlineUser: (userId: string) => void;
  removeOnlineUser: (userId: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  user: null,
  servers: [],
  activeServer: null,
  activeChannel: null,
  channels: [],
  messages: [],
  conversations: [],
  activeConversation: null,
  typingUsers: new Map(),
  onlineUsers: new Set(),

  setUser: (user) => set({ user }),
  setServers: (servers) => set({ servers }),
  setActiveServer: (server) => set({ activeServer: server }),
  setChannels: (channels) => set({ channels }),
  setActiveChannel: (channel) => set({ activeChannel: channel }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  updateMessage: (messageId, updates) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m._id === messageId ? { ...m, ...updates } : m
      ),
    })),
  removeMessage: (messageId) =>
    set((state) => ({
      messages: state.messages.filter((m) => m._id !== messageId),
    })),
  setConversations: (conversations) => set({ conversations }),
  setActiveConversation: (conversation) => set({ activeConversation: conversation }),
  addConversation: (conversation) =>
    set((state) => ({ conversations: [conversation, ...state.conversations] })),
  setTypingUsers: (key, users) =>
    set((state) => {
      const newMap = new Map(state.typingUsers);
      newMap.set(key, users);
      return { typingUsers: newMap };
    }),
  setOnlineUsers: (users) => set({ onlineUsers: users }),
  addOnlineUser: (userId) =>
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.add(userId);
      return { onlineUsers: newSet };
    }),
  removeOnlineUser: (userId) =>
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.delete(userId);
      return { onlineUsers: newSet };
    }),
}));
