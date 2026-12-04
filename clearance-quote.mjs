const RETRY_FALLBACK_MS = 2_000;
const MAX_TIMER_MS = 2_147_483_647;

function readRetryDelay(value) {
  const header = value?.trim();
  if (!header) return RETRY_FALLBACK_MS;
  if (/^[0-9]+$/.test(header)) return Math.min(Number(header) * 1_000, Number.MAX_SAFE_INTEGER);
  // Reject non-date number strings that Date.parse may otherwise interpret as dates.
  if (!/^[A-Za-z]{3,9}[, ]/.test(header)) return RETRY_FALLBACK_MS;
  const retryAt = Date.parse(header);
  return Number.isFinite(retryAt) ? Math.max(0, retryAt - Date.now()) : RETRY_FALLBACK_MS;
}

const form = document.querySelector('[data-clearance-enquiry]');
if (form instanceof HTMLFormElement) initialize(form);

function initialize(form) {
  const endpoint = '/api/clearance-enquiry/';
  const submit = form.querySelector('[data-clearance-submit]');
  const status = form.querySelector('[data-clearance-status]');
  const confirmation = form.parentElement.querySelector('[data-clearance-confirmation]');
  const fieldsets = [...form.querySelectorAll('fieldset')];
  let ready = false;
  let busy = false;
  let pending = null;
  let retryUntil = null;

  function report(message) {
    status.textContent = message;
    if (message) status.focus();
  }

  function scheduleRetry() {
    const remaining = retryUntil - performance.now();
    if (remaining > 0) {
      setTimeout(scheduleRetry, Math.min(Math.ceil(remaining), MAX_TIMER_MS));
      return;
    }
    retryUntil = null;
    submit.disabled = !ready || busy;
    if (ready) status.textContent = 'You can retry the same enquiry now.';
  }

  function waitToRetry(reason, delay) {
    const seconds = Math.ceil(delay / 1_000);
    const wait = seconds > 60 ? ' Wait until the retry button is available.'
      : seconds > 0 ? ' Wait ' + seconds + (seconds === 1 ? ' second.' : ' seconds.') : '';
    report(reason + wait + ' Retry here to keep the same reference. For help, call ZQ.');
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!ready || busy || retryUntil !== null) return;
    if (!pending) {
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      pending = { submissionId: crypto.randomUUID(), consent: data.has('consent') };
      for (const [key, value] of data) {
        if (key !== 'consent' && value.trim()) pending[key] = value.trim();
      }
    }

    busy = true;
    submit.disabled = true;
    fieldsets.forEach(fieldset => { fieldset.disabled = true; });
    submit.textContent = 'Sending…';
    status.textContent = '';
    let retainReference = true;
    let retryDelay = RETRY_FALLBACK_MS;
    let invalidField;
    let message = '';
    try {
      const response = await fetch(endpoint, {
        method: 'POST', mode: 'same-origin', redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pending), signal: AbortSignal.timeout(10_000),
      });
      if ([429, 503].includes(response.status)) {
        retryDelay = readRetryDelay(response.headers.get('Retry-After'));
      }
      const result = await response.json();
      if (((response.status === 201 && result.status === 'accepted') ||
           (response.status === 200 && result.status === 'duplicate')) &&
          result.submissionId === pending.submissionId) {
        ready = false;
        retainReference = false;
        confirmation.querySelector('[data-clearance-reference]').textContent = result.submissionId;
        form.reset();
        form.hidden = true;
        confirmation.hidden = false;
        confirmation.focus();
        return;
      }
      if (response.status === 400 && result.status === 'invalid') {
        retainReference = false;
        invalidField = form.elements.namedItem(result.field);
        const label = invalidField instanceof HTMLElement ? invalidField.labels?.[0]?.firstChild?.textContent.trim() : '';
        message = label ? 'Please check ' + label.toLowerCase() + ' and try again.' : 'Please check your enquiry details and try again.';
      } else if (response.status === 409 && result.status === 'conflict') {
        ready = false;
        report('This reference cannot be reused. Call ZQ before sending another enquiry.');
      } else {
        waitToRetry(response.status === 429 && result.status === 'limited'
          ? 'There are too many attempts.' : 'We could not verify receipt.', retryDelay);
      }
    } catch {
      waitToRetry('We could not verify receipt.', retryDelay);
    } finally {
      busy = false;
      if (!retainReference) pending = null;
      fieldsets.forEach(fieldset => { fieldset.disabled = retainReference; });
      if (message) {
        report(message);
        if (invalidField instanceof HTMLElement) {
          invalidField.setAttribute('aria-invalid', 'true');
          invalidField.focus();
        }
      }
      if (ready && retainReference && retryDelay > 0) retryUntil = performance.now() + retryDelay;
      submit.disabled = !ready || retryUntil !== null;
      submit.textContent = retainReference ? 'Retry the same enquiry' : 'Request an assessment';
      if (retryUntil !== null) scheduleRetry();
    }
  });

  form.addEventListener('input', event => {
    if (event.target instanceof HTMLElement) event.target.removeAttribute('aria-invalid');
  });

  async function reveal() {
    const query = new URLSearchParams(location.search);
    const service = form.elements.namedItem('service');
    const requestedServices = query.getAll('service');
    if (!service.value && requestedServices.length === 1 &&
        Array.from(service.options).some(option => option.value === requestedServices[0] && option.value)) {
      service.value = requestedServices[0];
    }
    if (query.get('intent') === 'partner') {
      form.querySelector('[data-clearance-referral]').hidden = false;
      form.querySelector('[data-clearance-referral-copy]').hidden = false;
      form.elements.namedItem('partnerRole').disabled = false;
    }
    if (form.hasAttribute('data-clearance-live')) {
      try {
        if (typeof globalThis.crypto?.randomUUID === 'function') {
          const response = await fetch(endpoint, {
            mode: 'same-origin', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(3_000),
          });
          ready = response.ok && (await response.json()).status === 'ready';
        }
      } catch {
        ready = false;
      }
      form.parentElement.querySelector('[data-clearance-preview]')?.remove();
      form.parentElement.querySelector('[data-clearance-unavailable]').hidden = ready;
    }
    if (ready) {
      form.querySelectorAll('[data-clearance-private]').forEach(control => { control.disabled = false; });
      submit.hidden = false;
      submit.disabled = false;
    }
    form.hidden = form.hasAttribute('data-clearance-live') && !ready;
  }

  void reveal();
}
