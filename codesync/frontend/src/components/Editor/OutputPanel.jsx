import { useStore } from '../../store/useStore';
import styles from './OutputPanel.module.css';

export default function OutputPanel() {
  const { execOutput, execError, execTime, isExecuting } = useStore();

  if (isExecuting) {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={styles.title}>OUTPUT</span>
          <span className={styles.running}>⟳ executing…</span>
        </div>
        <div className={styles.body}>
          <span className={`${styles.placeholder} pulse`}>Running code…</span>
        </div>
      </div>
    );
  }

  const hasOutput = execOutput !== null || execError !== null;

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>OUTPUT</span>
        {execTime !== null && (
          <span className={styles.time}>{execTime}ms</span>
        )}
      </div>
      <div className={styles.body}>
        {!hasOutput && (
          <span className={styles.placeholder}>
            Press ▶ Run to execute JavaScript
          </span>
        )}
        {execError && (
          <pre className={styles.error}>{execError}</pre>
        )}
        {execOutput && (
          <pre className={styles.output}>{execOutput}</pre>
        )}
      </div>
    </div>
  );
}
