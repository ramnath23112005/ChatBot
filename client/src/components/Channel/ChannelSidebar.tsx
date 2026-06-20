import { useState, useEffect } from 'react';
import { useChatStore } from '../../utils/store';
import api from '../../utils/api';
import Avatar from '../UI/Avatar';
import Modal from '../UI/Modal';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Plus, Search } from 'lucide-react';
import type { Conversation } from '@shared/types';

export default function ChannelSidebar() {
  const conversations = useChatStore((s) => s.conversations);
  const setConversations = useChatStore((s) => s.setConversations);
  const activeConversation = useChatStore((s) => s.activeConversation);
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);
  const activeChannel = useChatStore((s) => s.activeChannel);
  const setActiveChannel = useChatStore((s) => s.setActiveChannel);
  const onlineUsers = useChatStore((s) => s.onlineUsers);
  const navigate = useNavigate();

  const [showNewDM, setShowNewDM] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  useEffect(() => {
    api.get('/conversations').then(({ data }) => {
      if (data.success) setConversations(data.data);
    });
  }, [setConversations]);

  const handleConversationClick = (conv: Conversation) => {
    setActiveConversation(conv);
    setActiveChannel(null);
    navigate(`/conversations/${conv._id}`);
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const { data } = await api.get(`/users/search?q=${q}`);
      if (data.success) setSearchResults(data.data);
    } catch {
      setSearchResults([]);
    }
  };

  const handleStartDM = async (userId: string) => {
    try {
      const { data } = await api.post('/conversations', { participantId: userId });
      if (data.success) {
        setShowNewDM(false);
        setSearchQuery('');
        setSearchResults([]);
        const res = await api.get('/conversations');
        if (res.data.success) setConversations(res.data.data);
        handleConversationClick(data.data);
      }
    } catch (err) {
      console.error('Failed to start DM:', err);
    }
  };

  return (
    <>
      <div className="w-60 bg-discord-750 flex flex-col">
        <div className="h-12 px-4 flex items-center border-b border-discord-700">
          <input
            type="text"
            placeholder="Find or start a conversation"
            className="w-full bg-discord-700 text-white text-sm px-2 py-1.5 rounded placeholder-discord-400 focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
          <div className="flex items-center justify-between px-2 py-1 mb-1">
            <span className="text-xs font-semibold text-discord-400 uppercase tracking-wider">
              Direct Messages
            </span>
            <button
              onClick={() => setShowNewDM(true)}
              className="text-discord-300 hover:text-white transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>

          {conversations.map((conv) => {
            const otherUser = (conv.participants as any[]).find(
              (p: any) => p._id !== useChatStore.getState().user?._id
            );
            if (!otherUser) return null;
            return (
              <button
                key={conv._id}
                onClick={() => handleConversationClick(conv)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm mb-0.5 transition-colors ${
                  activeConversation?._id === conv._id
                    ? 'bg-discord-700 text-white'
                    : 'text-discord-300 hover:bg-discord-700/50 hover:text-discord-200'
                }`}
              >
                <Avatar
                  src={otherUser.avatar}
                  name={otherUser.displayName}
                  size="sm"
                  status={onlineUsers.has(otherUser._id) ? 'online' : 'offline'}
                />
                <span className="truncate">{otherUser.displayName}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Modal isOpen={showNewDM} onClose={() => setShowNewDM(false)} title="New Direct Message">
        <div className="space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-discord-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-discord-700 border border-discord-600 rounded-lg text-white placeholder-discord-400 focus:outline-none focus:border-primary-500"
              placeholder="Search users..."
            />
          </div>
          <div className="max-h-60 overflow-y-auto space-y-1">
            {searchResults.map((user: any) => (
              <button
                key={user._id}
                onClick={() => handleStartDM(user._id)}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-discord-700 transition-colors text-left"
              >
                <Avatar src={user.avatar} name={user.displayName} size="sm" />
                <div>
                  <p className="text-white text-sm font-medium">{user.displayName}</p>
                  <p className="text-discord-400 text-xs">@{user.username}</p>
                </div>
              </button>
            ))}
            {searchQuery.length >= 2 && searchResults.length === 0 && (
              <p className="text-discord-400 text-sm text-center py-4">No users found</p>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
