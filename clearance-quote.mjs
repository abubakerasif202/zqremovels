export function initClearanceQuote(form, { search = location.search, beginAcceptedTracking } = {}) {
  const status = form.querySelector('[data-clearance-status]');
  const confirmation = form.parentElement.querySelector('[data-clearance-confirmation]');
  const endpoint = form.getAttribute('action');
  const query = new URLSearchParams(search);
  const service = form.elements.namedItem('service');
  const requestedServices = query.getAll('service');

  if (!service.value && requestedServices.length === 1 &&
      Array.from(service.options).some(option => option.value && option.value === requestedServices[0])) {
    service.value = requestedServices[0];
  }
  if (query.get('intent') === 'partner') {
    form.querySelector('[data-clearance-referral]').hidden = false;
    form.querySelector('[data-clearance-referral-copy]').hidden = false;
    form.elements.namedItem('partnerRole').disabled = false;
  }

  const submit = form.querySelector('[data-clearance-submit]');
  let sending = false;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!endpoint || sending || !confirmation.hidden || !form.reportValidity()) return;

    const payload = Object.fromEntries(new FormData(form));
    delete payload.redirect;
    payload.replyto = payload.email;
    sending = true;
    submit.disabled = true;
    status.textContent = 'Sending your clearance request…';

    let recordAcceptance;
    try {
      recordAcceptance = beginAcceptedTracking?.(payload.service);
    } catch {
      // Optional analytics must not interrupt provider delivery.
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
      return;
    } finally {
      sending = false;
      submit.disabled = false;
    }

    form.reset();
    form.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();

    if (!recordAcceptance) return;
    try {
      void Promise.resolve(recordAcceptance()).catch(() => {
        // Analytics delivery failure must not change an accepted enquiry.
      });
    } catch {
      // Consent could be unavailable; the accepted enquiry still stands.
    }
  });

  form.hidden = false;
}

const form = globalThis.document?.querySelector('[data-clearance-enquiry]');
if (form && form instanceof HTMLFormElement) initClearanceQuote(form);
