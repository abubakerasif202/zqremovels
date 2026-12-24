import { consumeBrief, pendingBrief, readBrowserStorage } from './site-src/resources/brief-transfer.mjs';

export function initClearanceQuote(form, { search = location.search, beginAcceptedTracking } = {}) {
  const status = form.querySelector('[data-clearance-status]');
  const confirmation = form.parentElement.querySelector('[data-clearance-confirmation]');
  const endpoint = form.getAttribute('action');
  const query = new URLSearchParams(search);
  const service = form.elements.namedItem('service');
  const requestedServices = query.getAll('service');

  const requiredDate = form.elements.namedItem('requiredDate');
  if (requiredDate && !requiredDate.min && (typeof HTMLInputElement === 'undefined' || requiredDate instanceof HTMLInputElement)) {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    requiredDate.min = today.toISOString().slice(0, 10);
  }

  if (!service.value && requestedServices.length === 1 &&
      Array.from(service.options).some(option => option.value && option.value === requestedServices[0])) {
    service.value = requestedServices[0];
  }
  if (query.get('intent') === 'partner') {
    form.querySelector('[data-clearance-referral]').hidden = false;
    form.querySelector('[data-clearance-referral-copy]').hidden = false;
    form.elements.namedItem('partnerRole').disabled = false;
  }

  const notes = form.elements.namedItem('notes');
  if (query.get('planner') === 'clearance' && notes && (typeof HTMLTextAreaElement === 'undefined' || notes instanceof HTMLTextAreaElement)) {
    const storage = readBrowserStorage('sessionStorage');
    if (pendingBrief(storage, 'clearance')) {
      const result = notes.disabled
        ? { status: 'preview' }
        : consumeBrief(storage, 'clearance', notes.value, notes.maxLength);
      if (result.status === 'added') notes.value = result.value;
      const feedback = {
        added: 'Clearance planner brief added. Review it before sending.',
        full: 'The planner brief did not fit without removing your notes. Your existing notes were kept.',
        preview: 'The walkthrough does not accept your planner details. Your summary is still available in the planner.',
      }[result.status];
      if (feedback) {
        const notice = document.createElement('p');
        notice.className = 'clearance-wide-field';
        notice.setAttribute('role', 'status');
        notice.textContent = feedback;
        notes.closest('label').after(notice);
      }
    }
  }

  const submit = form.querySelector('[data-clearance-submit]');
  const dispatchNotice = (name, detail) => {
    try {
      if (typeof CustomEvent === 'function' && typeof form.dispatchEvent === 'function') {
        form.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
      }
    } catch {
      // Optional event hooks must not affect the enquiry workflow.
    }
  };

  let started = false;
  const markStarted = event => {
    const target = event?.target;
    if (!target || typeof target.matches !== 'function') return;
    if (!target.matches('input:not([type="hidden"]), select, textarea')) return;
    if (form.dataset) form.dataset.zqDirty = 'true';
    if (started) return;
    started = true;
    dispatchNotice('zq:clearance-quote-start');
  };
  form.addEventListener('input', markStarted, true);
  form.addEventListener('change', markStarted, true);

  let invalidReported = false;
  form.addEventListener('invalid', () => {
    if (invalidReported) return;
    invalidReported = true;
    setTimeout(() => { invalidReported = false; }, 0);
    dispatchNotice('zq:clearance-quote-error');
  }, true);

  let sending = false;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!endpoint || sending || !confirmation.hidden || !form.reportValidity()) return;

    const payload = Object.fromEntries(new FormData(form));
    delete payload.redirect;
    payload.replyto = payload.email;
    sending = true;
    if (globalThis.window) globalThis.window.__zqFormSubmitting = true;
    submit.disabled = true;
    status.textContent = 'Sending your clearance request…';

    let recordAcceptance;
    try {
      recordAcceptance = beginAcceptedTracking?.(payload.service);
    } catch {
      // Optional event hooks must not interrupt provider delivery.
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(50_000),
      });
      const result = await response.json();
      if (!response.ok || result?.success !== true) throw new Error('Unconfirmed clearance request');
    } catch {
      if (confirmation.hidden) {
        status.textContent = 'We could not confirm your clearance request. You can try again or call ZQ Removals.';
        status.focus();
      }
      dispatchNotice('zq:clearance-quote-error');
      return;
    } finally {
      sending = false;
      if (globalThis.window) globalThis.window.__zqFormSubmitting = false;
      submit.disabled = false;
    }

    form.reset();
    if (form.dataset) delete form.dataset.zqDirty;
    form.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();

    const operationId = typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : '';
    dispatchNotice('zq:clearance-quote-accepted', { operationId });

    if (!recordAcceptance) return;
    try {
      void Promise.resolve(recordAcceptance()).catch(() => {
        // Delivery errors must not affect a confirmed enquiry.
      });
    } catch {
      // Consent could be unavailable; the confirmed enquiry still stands.
    }
  });
}

const form = globalThis.document?.querySelector('[data-clearance-enquiry]');
if (form && (typeof HTMLFormElement === 'undefined' || form instanceof HTMLFormElement)) {
  initClearanceQuote(form);
}
