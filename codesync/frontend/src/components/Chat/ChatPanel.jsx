import { useRef, useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import styles from './ChatPanel.module.css';

export default function ChatPanel({ onSendMessage }) {
  const { messages, username, color } = useStore();
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setText('');
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>CHAT</span>
        <span className={styles.msgCount}>{messages.length}</span>
      </div>

      <div className={styles.messages}>
        {messages.length === 0 && (
          <p className={styles.empty}>No messages yet. Say hi! 👋</p>
        )}
        {messages.map((msg) => {
          const isMe = msg.username === username;
          return (
            <div key={msg.id} className={`${styles.msg} ${isMe ? styles.mine : ''} slide-up`}>
              {!isMe && (
                <div className={styles.avatar} style={{ background: msg.color }}>
                  {msg.username[0]?.toUpperCase()}
                </div>
              )}
              <div className={styles.bubble} style={isMe ? { borderColor: color } : {}}>
                {!isMe && (
                  <span className={styles.sender} style={{ color: msg.color }}>
                    {msg.username}
                  </span>
                )}
                <p className={styles.text}>{msg.text}</p>
                <span className={styles.ts}>{formatTime(msg.ts)}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className={styles.inputRow}>
        <textarea
          className={styles.input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message… (Enter to send)"
          rows={2}
          maxLength={500}
        />
        <button
          className={styles.sendBtn}
          onClick={handleSend}
          disabled={!text.trim()}
        >
          ↑
        </button>
      </div>
    </div>
  );
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
