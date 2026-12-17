'use strict';

function getZonedParts(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return parts;
}

function getTimeZoneOffsetMinutes(date, timeZone) {
  const parts = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return (asUtc - date.getTime()) / 60000;
}

/** The next local top-of-hour instant at or after `date`, as a real UTC Date. */
function nextLocalHourBoundary(date, timeZone) {
  const parts = getZonedParts(date, timeZone);
  const offsetMinutes = getTimeZoneOffsetMinutes(date, timeZone);
  const localHourStartAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, 0, 0) - offsetMinutes * 60000;
  return localHourStartAsUtc > date.getTime() ? new Date(localHourStartAsUtc) : new Date(localHourStartAsUtc + 60 * 60000);
}

/**
 * Splits [start, end) into consecutive pieces, each confined to one local
 * wall-clock hour in `timeZone`. Required because the ShiftsAndTime math
 * functions assign a WHOLE row's duration to a single hour bucket based
 * on its observedAt — any interval-shaped source data (work sessions,
 * queue levels) must be pre-split before being handed to them, exactly
 * as the reference file's own comments describe.
 */
function splitIntoLocalHourSegments(start, end, timeZone) {
  const segments = [];
  let cursor = new Date(start);
  while (cursor < end) {
    const boundary = nextLocalHourBoundary(cursor, timeZone);
    const segmentEnd = boundary < end ? boundary : new Date(end);
    if (segmentEnd > cursor) segments.push({ start: new Date(cursor), end: segmentEnd });
    cursor = segmentEnd;
  }
  return segments;
}

/**
 * Generic step-function sweep: given +/-delta events, produces
 * level-constant segments across [start, end].
 */
function buildLevelSegments(deltas, start, end) {
  const sorted = [...deltas].sort((a, b) => a.at.getTime() - b.at.getTime());
  let level = 0;
  for (const d of sorted) if (d.at.getTime() <= start.getTime()) level += d.delta;

  const changePoints = [...new Set(sorted.filter((d) => d.at > start && d.at < end).map((d) => d.at.getTime()))].sort((a, b) => a - b);

  const segments = [];
  let cursor = start;
  let currentLevel = level;
  for (const pointMs of changePoints) {
    const point = new Date(pointMs);
    if (point > cursor) segments.push({ start: cursor, end: point, level: currentLevel });
    for (const d of sorted) if (d.at.getTime() === pointMs) currentLevel += d.delta;
    cursor = point;
  }
  if (end > cursor) segments.push({ start: cursor, end, level: currentLevel });
  return segments;
}

/** Combines a level sweep with hour-splitting: every returned segment is both level-constant AND confined to one local hour. */
function sweepIntoHourClippedSegments(deltas, start, end, timeZone) {
  const levelSegments = buildLevelSegments(deltas, start, end);
  const result = [];
  for (const seg of levelSegments) {
    for (const hourPiece of splitIntoLocalHourSegments(seg.start, seg.end, timeZone)) {
      result.push({ ...hourPiece, level: seg.level });
    }
  }
  return result;
}

module.exports = { splitIntoLocalHourSegments, buildLevelSegments, sweepIntoHourClippedSegments };