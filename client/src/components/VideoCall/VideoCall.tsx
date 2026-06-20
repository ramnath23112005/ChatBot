import { useEffect, useRef, useState } from 'react';
import { getSocket } from '../../utils/socket';
import { Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react';

interface VideoCallProps {
  roomId: string;
  onEnd: () => void;
}

export default function VideoCall({ roomId, onEnd }: VideoCallProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

  const configuration: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  useEffect(() => {
    const startCall = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setLocalStream(stream);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        const pc = new RTCPeerConnection(configuration);
        peerConnectionRef.current = pc;

        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            const socket = getSocket();
            socket.emit('call:ice-candidate', {
              candidate: event.candidate.toJSON(),
              to: roomId,
            });
          }
        };

        pc.ontrack = (event) => {
          if (remoteVideoRef.current && event.streams[0]) {
            remoteVideoRef.current.srcObject = event.streams[0];
          }
        };

        const socket = getSocket();
        socket.emit('call:join', { room: roomId });

        socket.on('call:offer', async (data: any) => {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:answer', { sdp: answer, to: data.from });
        });

        socket.on('call:answer', async (data: any) => {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        });

        socket.on('call:ice-candidate', async (data: any) => {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
          } catch (e) {
            console.error('Error adding ICE candidate:', e);
          }
        });

        socket.on('call:user-left', () => {
          onEnd();
        });
      } catch (err) {
        console.error('Failed to start video call:', err);
        onEnd();
      }
    };

    startCall();

    return () => {
      localStream?.getTracks().forEach((track) => track.stop());
      peerConnectionRef.current?.close();
      const socket = getSocket();
      socket.emit('call:leave', { room: roomId });
      socket.off('call:offer');
      socket.off('call:answer');
      socket.off('call:ice-candidate');
      socket.off('call:user-left');
    };
  }, [roomId]);

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoOff;
      });
      setIsVideoOff(!isVideoOff);
    }
  };

  const endCall = () => {
    const socket = getSocket();
    socket.emit('call:end', { to: roomId });
    socket.emit('call:leave', { room: roomId });
    localStream?.getTracks().forEach((track) => track.stop());
    peerConnectionRef.current?.close();
    onEnd();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="flex-1 flex items-center justify-center relative">
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="max-w-full max-h-full"
        />
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-4 right-4 w-48 rounded-lg shadow-lg border-2 border-discord-700"
        />
      </div>

      <div className="flex items-center justify-center gap-4 py-6 bg-discord-900">
        <button
          onClick={toggleMute}
          className={`p-4 rounded-full transition-colors ${
            isMuted ? 'bg-red-500 text-white' : 'bg-discord-700 text-white hover:bg-discord-600'
          }`}
        >
          {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
        </button>
        <button
          onClick={toggleVideo}
          className={`p-4 rounded-full transition-colors ${
            isVideoOff ? 'bg-red-500 text-white' : 'bg-discord-700 text-white hover:bg-discord-600'
          }`}
        >
          {isVideoOff ? <VideoOff size={24} /> : <Video size={24} />}
        </button>
        <button
          onClick={endCall}
          className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors"
        >
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
}
