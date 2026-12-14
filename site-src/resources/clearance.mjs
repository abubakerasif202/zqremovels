import { compactText, dateOnly, formActions, initBriefForm, CLEARANCE_NOTES_LIMIT, readBrowserStorage, stageBrief } from './brief-transfer.mjs';

const sizes = { studio: 'Studio or one bedroom', two: 'Two bedrooms', three: 'Three bedrooms', larger: 'Four or more bedrooms', room: 'One room or selected items' };
const scope = { full: 'Full property', partial: 'Selected rooms or items', unsure: 'Scope to discuss' };
const areas = { living: 'Living areas', sleeping: 'Bedrooms', kitchen: 'Kitchen and utility rooms', outdoor: 'Garage, shed or outdoor areas' };
const ROOM_NOTE_LENGTH = 64;

export function buildClearanceBrief(details) {
  const date = dateOnly(details.handover);
  const parts = [
    Object.hasOwn(scope, details.scope) && `Scope: ${scope[details.scope]}`,
    Object.hasOwn(sizes, details.size) && `Property size: ${sizes[details.size]}`,
    ...Object.entries(areas).map(([key,label]) => {
      const value = compactText(details[key], ROOM_NOTE_LENGTH);
      return value && `${label}: ${value}`;
    }),
    ...Object.entries({ retain: 'Retain', relocate: 'Relocate separately', disposal: 'Assess for disposal', access: 'Access requirements' }).map(([key,label]) => {
      const value = compactText(details[key], 56);
      return value && `${label}: ${value}`;
    }),
    date && `Property handover: ${date}, to discuss`,
  ].filter(Boolean);
  return parts.length ? compactText('Clearance assessment brief: ' + parts.join('; '), CLEARANCE_NOTES_LIMIT) : '';
}
const selectField = (name,label,entries) => `<label>${label}<select name="${name}"><option value="">Choose if known</option>${Object.entries(entries).map(([key,value]) => `<option value="${key}">${value}</option>`).join('')}</select></label>`;

export function render() {
  return `<h2>Prepare your house clearance assessment</h2>
  <p>Make a short assessment list for the rooms involved. This planner describes the work to discuss; it does not price a clearance or confirm a handover date.</p>
  <form data-planning-form hidden>
    <fieldset><legend>Property and scope</legend><div class="planning-fields">
      ${selectField('scope','Full or partial clearance',scope)}
      ${selectField('size','Approximate property size',sizes)}
      ${Object.entries(areas).map(([name,label]) => `<label>${label}<input name="${name}" maxlength="${ROOM_NOTE_LENGTH}"></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>Keep, move or assess</legend><div class="planning-fields">
      <label>Items to retain<input name="retain" maxlength="56"></label>
      <label>Items to relocate separately<input name="relocate" maxlength="56"></label>
      <label>Items to assess for disposal<input name="disposal" maxlength="56"></label>
      <label>Access requirements<input name="access" maxlength="56" placeholder="For example: stairs, lift or parking"></label>
      <label>Property handover deadline<input name="handover" type="date" min="2000-01-01" max="2099-12-31"></label>
    </div></fieldset>
    <p>Entries are saved when browser storage is available. Transferring fills an enquiry for you to review; it does not send it. Leave out addresses, access codes, documents and contact details.</p>
    ${formActions('Transfer brief to clearance enquiry')}
  </form>
  <p><a href="/house-clearance-prices-adelaide/">What affects a clearance assessment</a> or <a href="/get-clearance-quote/">open the clearance enquiry</a>.</p>`;
}

export function init(root) {
  const controls = initBriefForm(root, buildClearanceBrief, 'clearance');
  if (!controls) return;
  const { form, getBrief, status } = controls;
  form.querySelector('[data-send-brief]').addEventListener('click', () => {
    const brief = getBrief();
    if (!brief) return;
    if (!stageBrief(readBrowserStorage('sessionStorage'), 'clearance', brief)) {
      status.textContent = 'Transfer is unavailable in this browser. You can copy the summary into the clearance enquiry instead.';
      return;
    }
    const query = new URLSearchParams({ planner: 'clearance' });
    const scope = form.elements.namedItem('scope').value;
    if (scope === 'partial' || scope === 'full') query.set('service', scope);
    window.location.assign('/get-clearance-quote/?' + query);
  });
}
