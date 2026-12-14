import { compactText, dateOnly, formActions, initBriefForm, OFFICE_BRIEF_LIMIT, readBrowserStorage, stageBrief, wholeCount } from './brief-transfer.mjs';

const inventory = {
  workstations: 'Workstations', desks: 'Desks', chairs: 'Chairs',
  computers: 'Computers', monitors: 'Monitors', cabinets: 'Filing cabinets', meetingTables: 'Meeting tables',
};
const accessValues = { confirmed: 'Confirmed', check: 'Still to confirm', notNeeded: 'Not needed' };
const planningDetails = {
  staffSequence: 'Staff sequence',
  downtime: 'Downtime to plan around',
  restart: 'Business restart requirements',
  equipmentPacking: 'Packing needs',
  meetingInventory: 'Meeting-room items',
};

export function buildOfficeBrief(details) {
  const counts = Object.entries(inventory).flatMap(([key, label]) => {
    const count = wholeCount(details[key]);
    return count === null ? [] : [`${label}: ${count}`];
  });
  const lift = Object.hasOwn(accessValues, details.lift) ? accessValues[details.lift] : '';
  const dock = Object.hasOwn(accessValues, details.dock) ? accessValues[details.dock] : '';
  const staffDate = dateOnly(details.staffDate);
  const parts = [
    counts.join(', '),
    lift && `Lift: ${lift}`, dock && `Loading dock: ${dock}`,
    staffDate && `Staff move date to discuss: ${staffDate}`,
    ...Object.entries(planningDetails).map(([key, label]) => {
      const value = compactText(details[key], 58);
      return value && `${label}: ${value}`;
    }),
  ].filter(Boolean);
  return parts.length ? compactText('Office relocation brief: ' + parts.join('; '), OFFICE_BRIEF_LIMIT) : '';
}

const accessField = (name, title) => `<label>${title}<select name="${name}"><option value="">Choose if known</option><option value="check">Still to confirm</option><option value="confirmed">Confirmed</option><option value="notNeeded">Not needed</option></select></label>`;
export function render() {
  return `<h2>Build your office relocation brief</h2>
  <p>Record the equipment, access and staff schedule to discuss with your move coordinator. Dates and downtime are planning requirements, not confirmed availability or completion commitments.</p>
  <form data-planning-form hidden>
    <fieldset><legend>Office inventory</legend><div class="planning-fields">
      ${Object.entries(inventory).map(([name,label]) => `<label>${label}<input name="${name}" type="number" inputmode="numeric" min="0" max="1000" step="1"></label>`).join('')}
      <label>Other meeting-room inventory<input name="meetingInventory" maxlength="58" placeholder="For example: whiteboard and presentation screen"></label>
    </div></fieldset>
    <fieldset><legend>Access and business continuity</legend><div class="planning-fields">
      ${accessField('lift', 'Service lift booking')}${accessField('dock','Loading dock booking')}
      <label>Staff relocation date to discuss<input name="staffDate" type="date" min="2000-01-01" max="2099-12-31"></label>
      <label>Staff move sequence<input name="staffSequence" maxlength="58" placeholder="For example: reception after customer hours"></label>
      <label>Downtime to plan around<input name="downtime" maxlength="58" placeholder="For example: dispatch closed only after 4 pm"></label>
      <label>Business restart requirements<input name="restart" maxlength="58" placeholder="For example: bring dispatch back online first"></label>
      <label>Equipment packing needs<input name="equipmentPacking" maxlength="58" placeholder="For example: label matching monitors and cables"></label>
    </div></fieldset>
    <p>Entries are saved when browser storage is available. Transferring fills an enquiry for you to review; it does not send it. Leave out names, contacts, access codes and confidential information.</p>
    ${formActions('Transfer brief to moving quote')}
  </form>
  <p><a href="/office-removals-adelaide/">Compare office moving services</a> or <a href="/contact-us/#quote-form">open the moving enquiry</a>.</p>`;
}

export function init(root) {
  const controls = initBriefForm(root, buildOfficeBrief, 'office');
  if (!controls) return;
  const { form, getBrief, status } = controls;
  form.querySelector('[data-send-brief]').addEventListener('click', () => {
    const brief = getBrief();
    if (!brief) return;
    if (!stageBrief(readBrowserStorage('sessionStorage'), 'office', brief)) {
      status.textContent = 'Transfer is unavailable in this browser. You can copy the summary into the moving enquiry instead.';
      return;
    }
    window.location.assign('/contact-us/?planner=office#quote-form');
  });
}
