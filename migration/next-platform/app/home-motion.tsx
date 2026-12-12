import styles from './home.module.css';

/** Decorative only: hidden from assistive technology, so it repeats nothing they need. */
export function MovingTruck() {
  return (
    <div className={styles.road} aria-hidden="true">
      <svg className={styles.truck} viewBox="0 0 220 100" width="220" height="100" focusable="false">
        <g className={styles.speed}><path d="M2 34h26M10 50h20M0 66h24" /></g>
        <rect className={styles.truckBox} x="36" y="14" width="108" height="62" rx="6" />
        <text className={styles.truckName} x="90" y="56" textAnchor="middle">ZQ</text>
        <path className={styles.truckCab} d="M148 32h30l22 24v20h-52z" />
        <path className={styles.truckGlass} d="M154 38h22l13 15h-35z" />
        {[66, 172].map((x) => (
          <g key={x} className={styles.wheel}>
            <circle cx={x} cy="78" r="14" />
            <path d={`M${x} 68v20M${x - 10} 78h20`} />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ServiceTicker({ words }: Readonly<{ words: readonly string[] }>) {
  return (
    <div className={styles.ticker} aria-hidden="true">
      <p>{words.join('  ✦  ')}</p>
    </div>
  );
}
