import { useState } from 'react';
import { useChatStore } from '../../utils/store';
import api from '../../utils/api';
import Modal from '../UI/Modal';
import { useNavigate } from 'react-router-dom';
import { Hash, Plus, Settings, Volume2, UserPlus, Trash2 } from 'lucide-react';

export default function ServerSidebar() {
  const activeServer = useChatStore((s) => s.activeServer);
  const setActiveServer = useChatStore((s) => s.setActiveServer);
  const channels = useChatStore((s) => s.channels);
  const activeChannel = useChatStore((s) => s.activeChannel);
  const setActiveChannel = useChatStore((s) => s.setActiveChannel);
  const navigate = useNavigate();

  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [addUserId, setAddUserId] = useState('');

  const handleChannelClick = (channel: any) => {
    setActiveChannel(channel);
    navigate(`/channels/${channel._id}`);
  };

  const handleCreateChannel = async () => {
    if (!channelName.trim() || !activeServer) return;
    try {
      const { data } = await api.post('/channels', {
        name: channelName.trim(),
        serverId: activeServer._id,
        type: 'text',
      });
      if (data.success) {
        setShowCreateChannel(false);
        setChannelName('');
        const res = await api.get(`/channels/server/${activeServer._id}`);
        if (res.data.success) useChatStore.getState().setChannels(res.data.data);
      }
    } catch (err) {
      console.error('Failed to create channel:', err);
    }
  };

  const handleAddMember = async () => {
    if (!addUserId.trim() || !activeServer) return;
    try {
      await api.post(`/servers/${activeServer._id}/members`, { userId: addUserId });
      setShowAddMember(false);
      setAddUserId('');
    } catch (err) {
      console.error('Failed to add member:', err);
    }
  };

  if (!activeServer) return null;

  return (
    <>
      <div className="w-60 bg-discord-800 flex flex-col">
        <div className="h-12 px-4 flex items-center justify-between border-b border-discord-700 group cursor-pointer hover:bg-discord-700">
          <h2 className="text-white font-semibold truncate">{activeServer.name}</h2>
          <button
            onClick={() => setShowServerSettings(true)}
            className="text-discord-300 hover:text-white opacity-0 group-hover:opacity-100 transition-all"
          >
            <Settings size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-xs font-semibold text-discard-400 uppercase tracking-wider">
              Text Channels
            </span>
            <button
              onClick={() => setShowCreateChannel(true)}
              className="text-discord-300 hover:text-white transition-colors"
            >
              <Plus size={14} />
            </button>
          </div>

          {channels.filter((c) => c.type === 'text').map((channel) => (
            <button
              key={channel._id}
              onClick={() => handleChannelClick(channel)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm mb-0.5 transition-colors ${
                activeChannel?._id === channel._id
                  ? 'bg-discord-700 text-white'
                  : 'text-discord-300 hover:bg-discord-700/50 hover:text-discord-200'
              }`}
            >
              <Hash size={16} />
              <span className="truncate">{channel.name}</span>
            </button>
          ))}

          <div className="mt-4">
            <span className="text-xs font-semibold text-discord-400 uppercase tracking-wider px-2 py-1">
              Voice Channels
            </span>
          </div>

          {channels.filter((c) => c.type === 'voice').map((channel) => (
            <button
              key={channel._id}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm mb-0.5 text-discord-300 hover:bg-discord-700/50 hover:text-discord-200 transition-colors"
            >
              <Volume2 size={16} />
              <span className="truncate">{channel.name}</span>
            </button>
          ))}
        </div>

        <div className="p-2 border-t border-discord-700">
          <button
            onClick={() => setShowAddMember(true)}
            className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors"
          >
            <UserPlus size={16} />
            Add Member
          </button>
        </div>
      </div>

      <Modal isOpen={showCreateChannel} onClose={() => setShowCreateChannel(false)} title="Create Channel">
        <div className="space-y-4">
          <input
            type="text"
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
            className="w-full px-3 py-2 bg-discord-700 border border-discord-600 rounded-lg text-white placeholder-discord-400 focus:outline-none focus:border-primary-500"
            placeholder="channel-name"
          />
          <button
            onClick={handleCreateChannel}
            disabled={!channelName.trim()}
            className="w-full bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white font-medium py-2 rounded-lg transition-colors"
          >
            Create Channel
          </button>
        </div>
      </Modal>

      <Modal isOpen={showAddMember} onClose={() => setShowAddMember(false)} title="Add Member">
        <div className="space-y-4">
          <input
            type="text"
            value={addUserId}
            onChange={(e) => setAddUserId(e.target.value)}
            className="w-full px-3 py-2 bg-discord-700 border border-discord-600 rounded-lg text-white placeholder-discord-400 focus:outline-none focus:border-primary-500"
            placeholder="User ID"
          />
          <button
            onClick={handleAddMember}
            disabled={!addUserId.trim()}
            className="w-full bg-primary-500 hover:bg-primary-600 disabled:opacity-50 text-white font-medium py-2 rounded-lg transition-colors"
          >
            Add
          </button>
        </div>
      </Modal>

      <Modal isOpen={showServerSettings} onClose={() => setShowServerSettings(false)} title="Server Settings">
        <div className="space-y-4">
          <p className="text-discord-300 text-sm">
            Server: <span className="text-white">{activeServer.name}</span>
          </p>
          <p className="text-discord-300 text-sm">
            Members: {activeServer.members?.length || 0}
          </p>
          <button
            onClick={async () => {
              if (confirm('Delete server? This cannot be undone.')) {
                try {
                  await api.delete(`/servers/${activeServer._id}`);
                  setActiveServer(null);
                  setShowServerSettings(false);
                  useChatStore.getState().setChannels([]);
                } catch (err) {
                  console.error('Failed to delete server:', err);
                }
              }
            }}
            className="w-full flex items-center justify-center gap-2 p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors text-sm"
          >
            <Trash2 size={16} />
            Delete Server
          </button>
        </div>
      </Modal>
    </>
  );
}
