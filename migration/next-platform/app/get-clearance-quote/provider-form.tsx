'use client';

import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { postPublicQuote } from '../../lib/public-quote-provider.mjs';

export function ClearanceProviderForm({ action, fields, children }: {
  action: string;
  fields: Readonly<Record<string, string>>;
  children: ReactNode;
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'uncertain' | 'accepted'>('idle');
  const inFlight = useRef(false);
  const accepted = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || accepted.current) return;
    const form = event.currentTarget;
    const payload = new FormData(form);
    const email = payload.get('email');
    if (typeof email === 'string') payload.set('replyto', email);
    inFlight.current = true;
    setState('sending');
    try {
      if (await postPublicQuote(payload, { action }) !== 'accepted') {
        setState('uncertain');
        return;
      }
      accepted.current = true;
      setState('accepted');
    } catch {
      setState('uncertain');
    } finally {
      inFlight.current = false;
    }
  }

  return <>
    <form method="post" action={action} onSubmit={submit} hidden={state === 'accepted'}>
      {Object.entries(fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <input type="checkbox" name="botcheck" hidden tabIndex={-1} autoComplete="off" />
      {children}
      <button className="button" type="submit" disabled={state === 'sending'}>Request an assessment</button>
      <p role="status">{state === 'sending' ? 'Sending your clearance request…' : state === 'uncertain'
        ? 'We could not confirm your clearance request. You can try again or call ZQ Removals.' : ''}</p>
    </form>
    {state === 'accepted' && <section tabIndex={-1} ref={(element) => element?.focus()} aria-labelledby="clearance-confirmation-title">
      <h2 id="clearance-confirmation-title">Clearance enquiry received</h2>
      <p>Your request has been sent to ZQ Removals.</p>
      <p>We’ll contact you to clarify the scope. Your appointment and quote will be confirmed separately.</p>
    </section>}
  </>;
}
