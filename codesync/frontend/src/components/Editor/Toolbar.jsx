import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { executeCode } from '../../services/api';
import toast from 'react-hot-toast';
import styles from './Toolbar.module.css';

const LANGUAGES = [
  { value: 'javascript', label: 'JS'         },
  { value: 'typescript', label: 'TS'         },
  { value: 'python',     label: 'Python'     },
  { value: 'html',       label: 'HTML'       },
  { value: 'css',        label: 'CSS'        },
  { value: 'json',       label: 'JSON'       },
  { value: 'markdown',   label: 'Markdown'   },
];

export default function Toolbar({
  roomId,
  isConnected,
  onLanguageChange,
  onLeave,
  onToggleChat,
  onToggleUsers,
  showChat,
  showUsers,
}) {
  const {
    language, theme, code,
    toggleTheme,
    setExecResult, setExecuting, isExecuting,
  } = useStore();

  const [copied, setCopied] = useState(false);

  async function handleRun() {
    if (language !== 'javascript') {
      toast.error('Only JavaScript execution is supported'); return;
    }
    setExecuting();
    try {
      const result = await executeCode(code, language);
      setExecResult(result);
    } catch (err) {
      setExecResult({ output: '', error: err.message, executionTime: 0 });
    }
  }

  function handleCopyRoomId() {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Room ID copied to clipboard!');
    }).catch(() => toast.error('Clipboard access denied'));
  }

  return (
    <div className={styles.toolbar}>

      {}
      <div className={styles.section}>
        <div className={styles.connDot} data-connected={isConnected} title={isConnected ? 'Connected' : 'Connecting…'} />
        <div className={styles.roomBadge}>
          <span className={styles.roomLabel}>ROOM</span>
          <code className={styles.roomId}>{roomId}</code>
          <button className={styles.iconBtn} onClick={handleCopyRoomId} title="Copy room ID">
            {copied ? '✓' : '⎘'}
          </button>
        </div>
      </div>

      {}
      <div className={styles.section}>
        <select
          className={styles.select}
          value={language}
          onChange={(e) => onLanguageChange(e.target.value)}
          title="Select language"
        >
          {LANGUAGES.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
      </div>

      {}
      <div className={styles.section}>
        {}
        <button
          className={styles.runBtn}
          onClick={handleRun}
          disabled={isExecuting || language !== 'javascript'}
          title={language !== 'javascript' ? 'Only JS supported' : 'Run code'}
        >
          {isExecuting ? '⟳' : '▶'}&nbsp;{isExecuting ? 'Running' : 'Run'}
        </button>

        {}
        <div className={styles.divider} />

        {}
        <button
          className={`${styles.iconBtn} ${showUsers ? styles.iconBtnActive : ''}`}
          onClick={onToggleUsers}
          title={showUsers ? 'Hide users' : 'Show users'}
        >
          👥
        </button>

        {}
        <button
          className={`${styles.iconBtn} ${showChat ? styles.iconBtnActive : ''}`}
          onClick={onToggleChat}
          title={showChat ? 'Hide chat' : 'Show chat'}
        >
          💬
        </button>

        {}
        <button
          className={styles.iconBtn}
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        {}
        <div className={styles.divider} />

        {}
        {onLeave && (
          <button
            className={styles.leaveBtn}
            onClick={onLeave}
            title="Leave room"
          >
            ⬡ Leave
          </button>
        )}
      </div>
    </div>
  );
}
