import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useStore } from './store/useStore';
import LandingPage from './components/Auth/LandingPage';
import RoomPage from './components/Room/RoomPage';
import { socketService } from './services/socket';

export default function App() {
  const [roomId, setRoomId] = useState(null);
  const { theme } = useStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  function handleEnter(id) {
    socketService.connect();
    setRoomId(id);
  }

  function handleLeave() {
    socketService.disconnect();
    setRoomId(null);
  }

  return (
    <>
      <Toaster
        position="bottom-left"
        toastOptions={{
          style: {
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.8rem',
          },
          success: { iconTheme: { primary: 'var(--accent)', secondary: '#000' } },
          error: { iconTheme: { primary: 'var(--danger)', secondary: '#fff' } },
        }}
      />

      {!roomId ? (
        <LandingPage onEnter={handleEnter} />
      ) : (
        <RoomPage roomId={roomId} onLeave={handleLeave} />
      )}
    </>
  );
}
