const minute = 60_000;
const hour = 60 * minute;
const localPattern = /^([1-9]\d{3})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const adelaide = new Intl.DateTimeFormat('en-AU', {
  timeZone: 'Australia/Adelaide',
  calendar: 'gregory',
  numberingSystem: 'latn',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'longOffset',
});

function localParts(epochMs) {
  const fields = Object.fromEntries(adelaide.formatToParts(epochMs).map(({ type, value }) => [type, value]));
  return {
    local: fields.year + '-' + fields.month + '-' + fields.day + 'T' + fields.hour + ':' + fields.minute,
    offset: fields.timeZoneName.slice(3),
  };
}

/**
 * Resolve a minute-precision Adelaide wall time. Never silently choose between
 * repeated times or advance a time skipped by the daylight-saving transition.
 */
export function resolveAdelaideSlot(local) {
  const match = typeof local === 'string' && localPattern.exec(local);
  if (!match) return { status: 'invalid' };
  const [year, month, day, hours, minutes] = match.slice(1).map(Number);
  // The booking contract is modern; historical Adelaide offsets include seconds.
  if (year < 2000) return { status: 'invalid' };
  const wall = Date.UTC(year, month - 1, day, hours, minutes);
  if (new Date(wall).toISOString().slice(0, 16) !== local) return { status: 'invalid' };

  const offsets = new Set([-24, 0, 24].map((relativeHours) => localParts(wall + relativeHours * hour).offset));
  const candidates = [];
  for (const offset of offsets) {
    const parts = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
    if (!parts) continue;
    const signedMinutes = (parts[1] === '-' ? -1 : 1) * (Number(parts[2]) * 60 + Number(parts[3]));
    const instant = wall - signedMinutes * minute;
    if (localParts(instant).local === local) candidates.push({ startUtc: new Date(instant).toISOString(), offset });
  }
  candidates.sort((a, b) => a.startUtc.localeCompare(b.startUtc));
  if (candidates.length === 0) return { status: 'nonexistent' };
  if (candidates.length > 1) return { status: 'ambiguous', candidates };
  return { status: 'ok', ...candidates[0] };
}
