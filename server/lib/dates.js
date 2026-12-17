'use strict';

const FIXED_OFFSET_HOURS = 2;
const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function pad(n, len = 2) {
  return String(n).padStart(len, '0');
}

/**
 * Converts a UTC ISO-8601 string ("...Z") into the same instant expressed
 * with a fixed +02:00 offset. This is a constant offset, NOT the
 * establishment's real IANA time zone — it does not account for daylight
 * saving. Internal business-day/analytics math is untouched and keeps
 * using computeBusinessDate/establishment.ianaTimeZone correctly; this
 * only changes what timestamps look like in outgoing JSON.
 */
function toFixedOffsetString(isoUtcString, offsetHours = FIXED_OFFSET_HOURS) {
  const date = new Date(isoUtcString);
  const shifted = new Date(date.getTime() + offsetHours * 3600000);

  const y = shifted.getUTCFullYear();
  const mo = pad(shifted.getUTCMonth() + 1);
  const d = pad(shifted.getUTCDate());
  const h = pad(shifted.getUTCHours());
  const mi = pad(shifted.getUTCMinutes());
  const s = pad(shifted.getUTCSeconds());
  const ms = pad(shifted.getUTCMilliseconds(), 3);
  const sign = offsetHours >= 0 ? '+' : '-';
  const offH = pad(Math.abs(offsetHours));

  return `${y}-${mo}-${d}T${h}:${mi}:${s}.${ms}${sign}${offH}:00`;
}

/**
 * JSON.stringify replacer applied globally via Express's "json replacer"
 * setting. Converts every UTC ISO timestamp in an outgoing response to a
 * fixed +02:00 string. Deliberately skips values with an epoch date of
 * 1970-01-01 — that's how Prisma serializes TIME-only columns
 * (Establishment.businessDayCutoff/opensAt/closesAt), which already
 * represent a local wall-clock time, not a real UTC instant, and must
 * not be shifted.
 */
function fixedOffsetJsonReplacer(key, value) {
  if (typeof value === 'string' && ISO_UTC_REGEX.test(value) && !value.startsWith('1970-01-01T')) {
    return toFixedOffsetString(value);
  }
  return value;
}

module.exports = { toFixedOffsetString, fixedOffsetJsonReplacer, FIXED_OFFSET_HOURS };