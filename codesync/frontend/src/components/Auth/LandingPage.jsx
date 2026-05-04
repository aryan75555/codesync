import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { createRoom } from '../../services/api';
import toast from 'react-hot-toast';
import styles from './LandingPage.module.css';

const COLOR_PALETTE = [
  '#FF6B6B','#4ECDC4','#45B7D1','#96CEB4',
  '#FFEAA7','#DDA0DD','#98D8C8','#F7DC6F',
  '#BB8FCE','#85C1E9','#82E0AA','#F1948A',
];

export default function LandingPage({ onEnter }) {
  const { username, color, setUsername, setColor } = useStore();
  const [joinId, setJoinId] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('create');

  async function handleCreate() {
    if (!username.trim()) { toast.error('Enter a username first'); return; }
    setLoading(true);
    try {
      const { roomId } = await createRoom(username.trim());
      onEnter(roomId);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleJoin() {
    if (!username.trim()) { toast.error('Enter a username first'); return; }
    const id = joinId.trim();
    if (!id) { toast.error('Enter a room ID'); return; }
    if (!/^[a-zA-Z0-9_-]{4,32}$/.test(id)) {
      toast.error('Room ID must be 4–32 alphanumeric chars');
      return;
    }
    onEnter(id);
  }

  return (
    <div className={styles.root}>
      {}
      <div className={styles.grid} aria-hidden />

      <div className={styles.card}>
        <header className={styles.header}>
          <div className={styles.logo}>
            <span className={styles.logoBracket}>{`{`}</span>
            <span className={styles.logoText}>CodeSync</span>
            <span className={styles.logoBracket}>{`}`}</span>
          </div>
          <p className={styles.tagline}>Real-time collaborative code editor</p>
        </header>

        {}
        <section className={styles.field}>
          <label className={styles.label}>Your username</label>
          <input
            className={styles.input}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="dev_ninja"
            maxLength={32}
            onKeyDown={(e) => e.key === 'Enter' && (mode === 'create' ? handleCreate() : handleJoin())}
            autoFocus
          />
        </section>

        {}
        <section className={styles.field}>
          <label className={styles.label}>Your cursor color</label>
          <div className={styles.palette}>
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                className={styles.swatch}
                style={{ background: c, outline: color === c ? `2px solid ${c}` : 'none', outlineOffset: 2 }}
                onClick={() => setColor(c)}
                title={c}
              />
            ))}
          </div>
        </section>

        {}
        <div className={styles.tabs}>
          <button className={`${styles.tab} ${mode === 'create' ? styles.tabActive : ''}`}
            onClick={() => setMode('create')}>Create Room</button>
          <button className={`${styles.tab} ${mode === 'join' ? styles.tabActive : ''}`}
            onClick={() => setMode('join')}>Join Room</button>
        </div>

        {mode === 'create' ? (
          <button className={styles.cta} onClick={handleCreate} disabled={loading}>
            {loading ? '⟳ Creating…' : '⚡ Create New Room'}
          </button>
        ) : (
          <div className={styles.joinRow}>
            <input
              className={styles.input}
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              placeholder="Room ID (e.g. a1b2c3d4)"
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            />
            <button className={styles.cta} onClick={handleJoin}>
              → Join
            </button>
          </div>
        )}

        <footer className={styles.footer}>
          <span className={styles.badge}>WS</span> WebSocket
          <span className={styles.badge}>↔</span> Redis Pub/Sub
          <span className={styles.badge}>⚡</span> Monaco Editor
        </footer>
      </div>
    </div>
  );
}
