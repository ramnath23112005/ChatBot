import { useState } from 'react';
import { useChatStore } from '../../utils/store';
import api from '../../utils/api';
import Modal from '../UI/Modal';
import { Plus, MessageSquare } from 'lucide-react';
import type { Server } from '@shared/types';

interface ServerListProps {
  servers: Server[];
}

export default function ServerList({ servers }: ServerListProps) {
  const setActiveServer = useChatStore((s) => s.setActiveServer);
  const setChannels = useChatStore((s) => s.setChannels);
  const setMessages = useChatStore((s) => s.setMessages);
  const activeServer = useChatStore((s) => s.activeServer);
  const [showCreate, setShowCreate] = useState(false);
  const [serverName, setServerName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleServerClick = async (server: Server) => {
    setActiveServer(server);
    setMessages([]);
    try {
      const { data } = await api.get(`/channels/server/${server._id}`);
      if (data.success) setChannels(data.data);
    } catch (err) {
      console.error('Failed to load channels:', err);
    }
  };

  const handleCreateServer = async () => {
    if (!serverName.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/servers', { name: serverName.trim() });
      if (data.success) {
        window.location.reload();
      }
    } catch (err) {
      console.error('Failed to create server:', err);
    }
    setLoading(false);
  };

  return (
    <>
      <div className="w-16 bg-discord-950 flex flex-col items-center py-3 gap-2 overflow-y-auto">
        <button
          onClick={() => {
            setActiveServer(null);
            setChannels([]);
          }}
          className="w-12 h-12 rounded-2xl bg-discord-800 hover:bg-primary-500 hover:rounded-xl transition-all flex items-center justify-center text-white"
        >
          <MessageSquare size={22} />
        </button>

        <div className="w-8 h-0.5 bg-discord-700 rounded" />

        {servers.map((server) => (
          <button
            key={server._id}
            onClick={() => handleServerClick(server)}
            className={`w-12 h-12 rounded-2xl hover:rounded-xl transition-all flex items-center justify-center text-white font-medium text-lg ${
              activeServer?._id === server._id
                ? 'bg-primary-500 rounded-xl'
                : 'bg-discord-700 hover:bg-primary-500'
            }`}
            title={server.name}
          >
            {server.name.charAt(0).toUpperCase()}
          </button>
        ))}

        <button
          onClick={() => setShowCreate(true)}
          className="w-12 h-12 rounded-2xl bg-discord-700 hover:bg-green-600 hover:rounded-xl transition-all flex items-center justify-center text-green-500 hover:text-white"
        >
          <Plus size={22} />
        </button>
      </div>

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Server">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-discord-300 mb-1">
              Server Name
            </label>
            <input
              type="text"
              value={serverName}
              onChange={(e) => setServerName(e.target.value)}
              className="w-full px-3 py-2 bg-discord-700 border border-discord-600 rounded-lg text-white placeholder-discord-400 focus:outline-none focus:border-primary-500"
              placeholder="Enter server name"
              maxLength={100}
            />
          </div>
          <button
            onClick={handleCreateServer}
            disabled={loading || !serverName.trim()}
            className="w-full bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white font-medium py-2 rounded-lg transition-colors"
          >
            {loading ? 'Creating...' : 'Create Server'}
          </button>
        </div>
      </Modal>
    </>
  );
}
