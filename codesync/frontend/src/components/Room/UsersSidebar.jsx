import { useStore } from '../../store/useStore';
import styles from './UsersSidebar.module.css';

export default function UsersSidebar() {
  const { users, typingUsers } = useStore();
  const myId = window.__mySocketId;

  return (
    <div className={styles.sidebar}>
      <div className={styles.header}>
        <span className={styles.title}>COLLABORATORS</span>
        <span className={styles.count}>{users.length}</span>
      </div>

      <ul className={styles.list}>
        {users.map((u) => {
          const isTyping = Object.values(typingUsers).includes(u.username);
          return (
            <li key={u.socketId} className={styles.user}>
              <div
                className={styles.avatar}
                style={{ background: u.color, borderColor: u.color }}
              >
                {u.username[0]?.toUpperCase()}
              </div>
              <div className={styles.info}>
                <span className={styles.name}>
                  {u.username}
                  {u.socketId === myId && <span className={styles.you}> (you)</span>}
                </span>
                {isTyping && (
                  <span className={styles.typing}>
                    <span className={styles.dot} />
                    <span className={styles.dot} />
                    <span className={styles.dot} />
                  </span>
                )}
              </div>
              <div className={styles.status} style={{ background: u.color }} title="Online" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
