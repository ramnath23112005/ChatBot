import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useChatStore } from '../../utils/store';
import Avatar from './Avatar';
import Modal from './Modal';
import { Settings, Moon, Sun, LogOut, Mic, Headphones } from 'lucide-react';

export default function UserPanel() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const onlineUsers = useChatStore((s) => s.onlineUsers);
  const [showSettings, setShowSettings] = useState(false);

  if (!user) return null;

  const statusColors = {
    online: 'bg-green-500',
    idle: 'bg-yellow-500',
    dnd: 'bg-red-500',
    offline: 'bg-gray-500',
  };

  return (
    <>
      <div className="bg-discord-800 border-t border-discord-700 p-2 flex items-center gap-2">
        <Avatar
          src={user.avatar}
          name={user.displayName}
          size="sm"
          status={user.status}
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{user.displayName}</p>
          <p className="text-xs text-discord-300 truncate">@{user.username}</p>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors">
            <Mic size={16} />
          </button>
          <button className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors">
            <Headphones size={16} />
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors"
          >
            <Settings size={16} />
          </button>
        </div>
      </div>

      <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="User Settings">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-discord-700/50 rounded-lg">
            <Avatar src={user.avatar} name={user.displayName} size="lg" />
            <div>
              <p className="font-medium text-white">{user.displayName}</p>
              <p className="text-sm text-discord-300">@{user.username}</p>
            </div>
          </div>

          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between p-3 bg-discord-700/50 rounded-lg hover:bg-discord-700 transition-colors text-white"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </span>
            <span className="text-sm text-discord-300">Toggle</span>
          </button>

          <button
            onClick={logout}
            className="w-full flex items-center gap-2 p-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </Modal>
    </>
  );
}
