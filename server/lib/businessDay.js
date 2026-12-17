'use strict';

/**
 * Computes the operational "business date" for a moment in time, per the
 * establishment's IANA time zone and configurable cutoff (Assumptions:
 * "display and business-day calculations use the establishment's IANA
 * time zone and configurable cutoff"). A sale at 1am still belongs to
 * "yesterday" if the cutoff is, say, 5am.
 */
function computeBusinessDate(establishment, atUtc) {
  const { ianaTimeZone, businessDayCutoff } = establishment;

  const localParts = new Intl.DateTimeFormat('en-US', {
    timeZone: ianaTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(atUtc);

  const get = (type) => Number(localParts.find((p) => p.type === type).value);
  const localYear = get('year');
  const localMonth = get('month');
  const localDay = get('day');
  const localSecondsOfDay = get('hour') * 3600 + get('minute') * 60 + get('second');

  const cutoff = new Date(businessDayCutoff);
  const cutoffSecondsOfDay = cutoff.getUTCHours() * 3600 + cutoff.getUTCMinutes() * 60 + cutoff.getUTCSeconds();

  let businessDate = new Date(Date.UTC(localYear, localMonth - 1, localDay));
  if (localSecondsOfDay < cutoffSecondsOfDay) {
    businessDate = new Date(businessDate.getTime() - 24 * 60 * 60 * 1000);
  }
  return businessDate;
}

module.exports = { computeBusinessDate };