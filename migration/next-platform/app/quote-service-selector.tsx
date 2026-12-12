import Link from 'next/link';
import styles from './quote-service-selector.module.css';

const services = [
  { value: 'moving', label: 'Moving', href: '/contact-us/#quote-form' },
  { value: 'clearance', label: 'House clearance', href: '/contact-us/?quote=clearance#quote-form' },
] as const;

export function QuoteServiceSelector({ selected }: { selected: 'moving' | 'clearance' }) {
  return <nav className={styles.selector} aria-label="Choose an enquiry service">
    <h2>What do you need help with?</h2>
    <p>Choose a service before entering your details.</p>
    <ul>
      {services.map(({ value, label, href }) => <li key={value}>
        {selected === value ? <span aria-current="true">{label}</span> : <Link href={href} prefetch={false}>{label}</Link>}
      </li>)}
    </ul>
  </nav>;
}
