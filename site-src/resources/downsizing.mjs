import { compactText, formActions, initBriefForm } from './brief-transfer.mjs';

const choices = { keep: 'Keep in place', relocate: 'Relocate to the new home', donate: 'Offer for donation, subject to acceptance', assess: 'Assess for disposal', hold: 'Hold until a decision is agreed' };
const handoverTasks = {
  dimensions: 'Measure doorways and destination space',
  mark: 'Label items by decision and destination',
  access: 'Confirm lift, loading and access arrangements',
  kept: 'Review remaining items with the resident or authorised representative',
  keys: 'Check rooms and agree when keys will be returned',
};

export function buildDownsizingBrief(details) {
  const parts = [];
  const from = compactText(details.sourceRooms, 120);
  const to = compactText(details.destination, 120);
  const prep = compactText(details.roomPrep, 120);
  if (from) parts.push(`Current rooms or inventory: ${from}`);
  if (to) parts.push(`Destination requirements: ${to}`);
  if (prep) parts.push(`Room preparation: ${prep}`);
  for (const i of [1, 2, 3]) {
    const item = compactText(details[`item${i}`], 72);
    const decision = details[`decision${i}`];
    if (item) parts.push(`${item} — ${Object.hasOwn(choices, decision) ? choices[decision] : choices.hold}`);
  }
  const done = Object.entries(handoverTasks).filter(([key]) => details[key] === 'on').map(([,label]) => label);
  const remaining = Object.entries(handoverTasks).filter(([key]) => details[key] !== 'on').map(([,label]) => label);
  if (parts.length || done.length) {
    if (done.length) parts.push('Completed: ' + done.join('; '));
    if (remaining.length) parts.push('Still to check: ' + remaining.join('; '));
  }
  return parts.join('\n');
}

export function render() {
  return `<h2>Plan what goes with you when downsizing</h2>
  <p>Work room by room at a pace that suits the resident. Keep undecided belongings in place until the resident or authorised representative agrees what happens next.</p>
  <form data-planning-form hidden>
    <fieldset><legend>Prepare rooms and belongings</legend><div class="planning-fields">
      <label>Existing property inventory<input name="sourceRooms" maxlength="120" placeholder="For example: living room, bedroom and shed"></label>
      <label>Destination property requirements<input name="destination" maxlength="120" placeholder="For example: smaller lounge and shared lift access"></label>
      <label>Room preparation<input name="roomPrep" maxlength="120" placeholder="For example: measure the sofa and leave spare keys aside"></label>
    </div></fieldset>
    <fieldset><legend>Make decisions together</legend><div class="planning-fields">
      ${[1,2,3].map(i=>`<label>Item or group ${i}<input name="item${i}" maxlength="72"></label>
      <label>Decision for item or group ${i}<select name="decision${i}"><option value="">Not decided</option>${Object.entries(choices).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>`).join('')}
    </div></fieldset>
    <fieldset><legend>Handover checklist</legend><div class="planning-fields">
      ${Object.entries(handoverTasks).map(([key,label])=>`<label><input type="checkbox" name="${key}"> ${label}</label>`).join('')}
    </div></fieldset>
    <p>Entries are saved when browser storage is available. Print or copy the summary to share it yourself. Leave out names, contacts and access codes.</p>
    ${formActions()}
  </form>
  <p><a href="/property-clearance-adelaide/#clearance-planner">Build a clearance preparation brief</a> or <a href="/get-clearance-quote/?service=downsizing">request a downsizing assessment</a>.</p>`;
}

export function init(root) { initBriefForm(root, buildDownsizingBrief, 'downsizing'); }
