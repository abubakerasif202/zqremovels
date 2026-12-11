'use client';

import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { intakeMessage } from './intake-messages';

function markEnhanced(form: HTMLFormElement | null) {
  if (form) form.dataset.enhanced = "true";
}

export function ClearanceForm({ submissionId, children, initialMessage }: {
  submissionId: string;
  children: ReactNode;
  initialMessage?: string;
}) {
  const [message, setMessage] = useState(initialMessage ?? '');
  const [pending, setPending] = useState(false);
  const [finished, setFinished] = useState(false);
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || finished) return;
    const form = event.currentTarget;
    const data = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (typeof value === 'string') data.append(name, value);
    }
    inFlight.current = true;
    setPending(true);
    setMessage('Saving synthetic enquiry…');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
      const result: unknown = await response.json();
      const status = result && typeof result === 'object' && 'status' in result ? result.status : undefined;
      if (response.ok && (status === 'accepted' || status === 'duplicate')) {
        setFinished(true);
      }
      setMessage(intakeMessage(status));
    } catch {
      setMessage(intakeMessage('pending'));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <form data-enhanced="false" ref={markEnhanced} method="post" action="/api/clearance-intake/" onSubmit={submit}>
      <input type="hidden" name="submissionId" value={submissionId} />
      {children}
      <button className="button" type="submit" disabled={pending || finished}>Submit synthetic enquiry</button>
      <p role="status" aria-live="polite">{message}</p>
    </form>
  );
}
