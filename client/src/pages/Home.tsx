import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useChatStore } from '../utils/store';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import ServerSidebar from '../components/Server/ServerSidebar';
import ChannelSidebar from '../components/Channel/ChannelSidebar';
import ChatView from '../components/Chat/ChatView';
import UserPanel from '../components/UI/UserPanel';
import ServerList from '../components/Server/ServerList';

export default function HomePage() {
  const { user } = useAuth();
  const setServers = useChatStore((s) => s.setServers);
  const setUser = useChatStore((s) => s.setUser);
  const servers = useChatStore((s) => s.servers);
  const activeServer = useChatStore((s) => s.activeServer);

  useEffect(() => {
    if (user) {
      setUser(user);
      api.get('/servers').then(({ data }) => {
        if (data.success) setServers(data.data);
      });
    }
  }, [user, setServers, setUser]);

  return (
    <div className="flex h-screen bg-white dark:bg-discord-900">
      <ServerList servers={servers} />
      {activeServer ? (
        <>
          <ChannelSidebar />
          <div className="flex-1 flex flex-col">
            <Routes>
              <Route path="channels/:channelId" element={<ChatView />} />
              <Route path="conversations/:conversationId" element={<ChatView />} />
              <Route path="*" element={<ChatView />} />
            </Routes>
          </div>
          <UserPanel />
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center text-discord-400">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">Welcome to Chat App</h2>
            <p>Select a server to start chatting</p>
          </div>
        </div>
      )}
    </div>
  );
}
