import { useEffect, useState, useCallback } from 'react';
import { useStore } from '../../store/useStore';
import { useCollaboration } from '../../hooks/useCollaboration';
import { socketService } from '../../services/socket';

import Toolbar      from '../Editor/Toolbar';
import CollabEditor from '../Editor/CollabEditor';
import OutputPanel  from '../Editor/OutputPanel';
import UsersSidebar from './UsersSidebar';
import ChatPanel    from '../Chat/ChatPanel';

import styles from './RoomPage.module.css';

export default function RoomPage({ roomId, onLeave }) {
  const { theme, setLanguage, setCode } = useStore();
  const [showChat,    setShowChat]    = useState(true);
  const [showUsers,   setShowUsers]   = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  const {
    emitCodeChange,
    emitCursorMove,
    emitSelectionChange,
    emitChatMessage,
    emitTypingStart,
    emitTypingStop,
  } = useCollaboration(roomId, { setIsConnected });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (socketService.id) {
        window.__mySocketId = socketService.id;
        clearInterval(interval);
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  const handleLanguageChange = useCallback((lang) => {
    setLanguage(lang);
  }, [setLanguage]);

  const handleCodeChange = useCallback((value, lang) => {
    emitCodeChange(value, null, lang);
  }, [emitCodeChange]);

  return (
    <div className={styles.root}>

      {}
      <Toolbar
        roomId={roomId}
        isConnected={isConnected}
        onLanguageChange={handleLanguageChange}
        onLeave={onLeave}
        onToggleChat={() => setShowChat(v => !v)}
        onToggleUsers={() => setShowUsers(v => !v)}
        showChat={showChat}
        showUsers={showUsers}
      />

      {}
      <div className={styles.content}>

        {}
        <div className={styles.editorCol}>
          <CollabEditor
            onCodeChange={handleCodeChange}
            onCursorMove={emitCursorMove}
            onSelectionChange={emitSelectionChange}
            onTypingStart={emitTypingStart}
            onTypingStop={emitTypingStop}
          />
          <OutputPanel />
        </div>

        {}
        {showUsers && <UsersSidebar />}

        {}
        {showChat && <ChatPanel onSendMessage={emitChatMessage} />}

      </div>

      {}
      <button
        className={`${styles.fab} ${!showChat ? styles.fabActive : ''}`}
        onClick={() => setShowChat(v => !v)}
        title={showChat ? 'Hide chat' : 'Show chat'}
        aria-label="Toggle chat"
      >
        💬
      </button>

    </div>
  );
}
