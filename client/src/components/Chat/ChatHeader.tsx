import { useChatStore } from '../../utils/store';
import { Hash, Users, Pin, Search, Phone, Video } from 'lucide-react';

export default function ChatHeader() {
  const activeChannel = useChatStore((s) => s.activeChannel);
  const activeConversation = useChatStore((s) => s.activeConversation);
  const user = useChatStore((s) => s.user);

  const otherUser = activeConversation
    ? (activeConversation.participants as any[]).find((p: any) => p._id !== user?._id)
    : null;

  const title = activeChannel
    ? `# ${activeChannel.name}`
    : otherUser
    ? otherUser.displayName
    : '';

  const topic = activeChannel?.topic;

  return (
    <div className="h-12 px-4 flex items-center justify-between border-b border-discord-700 bg-discord-800">
      <div className="flex items-center gap-2">
        <Hash size={20} className="text-discord-400" />
        <h3 className="text-white font-semibold">{title}</h3>
        {topic && (
          <>
            <span className="text-discord-400 mx-1">|</span>
            <span className="text-discord-300 text-sm truncate max-w-md">{topic}</span>
          </>
        )}
      </div>
      <div className="flex items-center gap-2">
        {activeConversation && (
          <>
            <button className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors">
              <Phone size={16} />
            </button>
            <button className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors">
              <Video size={16} />
            </button>
          </>
        )}
        <button className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors">
          <Pin size={16} />
        </button>
        <button className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors">
          <Users size={16} />
        </button>
        <button className="p-2 text-discord-300 hover:text-white hover:bg-discord-700 rounded transition-colors">
          <Search size={16} />
        </button>
      </div>
    </div>
  );
}
