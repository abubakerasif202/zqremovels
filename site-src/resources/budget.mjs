import { calculateMovingEstimate, callOutHours, formatMoney, incExPhrase, minimumBookingHours } from '../data/pricing-math.mjs';
import { rememberEstimate } from './estimate-storage.mjs';

const maxPlanningHours = 24;
const packageKeys = ['small', 'large2', 'large3'];
const packageLabels = {
  small: 'Small truck — crew confirmed with quote',
  large2: 'Large truck — two movers',
  large3: 'Large truck — three movers',
};

export function movingBudget(hours, rateInCents) {
  if (!Number.isFinite(hours) || hours <= 0 || hours > maxPlanningHours || !Number.isInteger(hours * 2)
    || !Number.isSafeInteger(rateInCents) || rateInCents <= 0) return null;
  return calculateMovingEstimate({ requestedHours: hours, ratePerHalfHour: rateInCents });
}

export function render({ ratePackages }) {
  const options = packageKeys.map((key) => {
    const rate = ratePackages[key].halfHour;
    return `<option value="${key}" data-rate="${rate.ex}">${packageLabels[key]} — ${incExPhrase(rate, 'per 30 minutes')}</option>`;
  }).join('');
  return `<h2>Moving budget planner</h2>
  <p>Compare published hourly local-moving options only. Each estimate includes the ${minimumBookingHours}-hour moving minimum, ${callOutHours}-hour call-out and GST. It does not confirm a booking or apply to clearance or separately assessed jobs.</p>
  <form data-budget-form hidden>
    <div class="planning-fields">
      <label>Truck and crew<select name="truck" required><option value="">Select a truck and crew</option>${options}</select></label>
      <label>Estimated moving hours (excluding call-out)<input name="hours" type="number" min="0.5" max="${maxPlanningHours}" step="0.5" inputmode="decimal" required></label>
    </div>
    <p class="planning-actions"><button class="button button-primary" type="submit">Estimate moving budget</button> <button class="button button-secondary" type="reset">Reset</button></p>
    <p data-budget-status role="status"></p>
    <dl data-budget-results hidden>
      <dt>Billed moving hours</dt><dd data-budget-value="billedHours"></dd>
      <dt>Minimum booking cost (incl. GST)</dt><dd data-budget-value="minimum"></dd>
      <dt>Moving time</dt><dd data-budget-value="moving"></dd>
      <dt>Call-out</dt><dd data-budget-value="callOut"></dd>
      <dt>GST included in estimate</dt><dd data-budget-value="gst"></dd>
      <dt>Estimated total (incl. GST)</dt><dd><strong data-budget-value="total"></strong></dd>
    </dl>
  </form>
  <p>Optional <a href="/packing-services-adelaide/">packing services</a> are not included and are quoted separately. <a href="/contact-us/#quote-form">Ask for a quote</a> to confirm your move details.</p>
  <noscript><p>Use the published pricing information on this page to compare truck and crew packages.</p></noscript>`;
}

export function init(root) {
  const form = root.querySelector('[data-budget-form]');
  const status = form.querySelector('[data-budget-status]');
  const results = form.querySelector('[data-budget-results]');
  const display = Object.fromEntries(Array.from(results.querySelectorAll('[data-budget-value]'))
    .map((node) => [node.dataset.budgetValue, node]));
  rememberEstimate(form, 'budget', ['truck', 'hours']);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const { truck, hours } = form.elements;
    const rate = Number(truck.selectedOptions[0]?.dataset.rate);
    const estimate = movingBudget(hours.valueAsNumber, rate);
    if (!estimate) {
      results.hidden = true;
      status.textContent = 'Select a package and enter a moving time in half-hour increments.';
      return;
    }

    const gstPair = ({ inc, ex }) => `${formatMoney(inc)} incl. GST (${formatMoney(ex)} ex GST)`;
    for (const [key, value] of Object.entries({
      billedHours: estimate.billedHours,
      minimum: formatMoney(estimate.minimum.inc),
      moving: gstPair(estimate.moving),
      callOut: gstPair(estimate.callOut),
      gst: formatMoney(estimate.total.gst),
      total: formatMoney(estimate.total.inc),
    })) display[key].textContent = value;

    results.hidden = false;
    status.textContent = `Estimated total: ${formatMoney(estimate.total.inc)} incl. GST.`;
  });
  form.addEventListener('reset', () => {
    results.hidden = true;
    status.textContent = '';
  });
  form.addEventListener('input', () => {
    if (results.hidden) return;
    results.hidden = true;
    status.textContent = 'Inputs changed. Estimate the budget again to update the total.';
  });
  form.hidden = false;
}
