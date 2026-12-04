import type { IPTVChannel } from './m3uParser.ts';

export interface EPGProgram {
  title: string;
  start: Date;
  stop: Date;
  desc: string | null;
}

export type EPGMap = Record<string, EPGProgram[]>;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&#x27;/gi, "'");
}

function getAttr(attrString: string, name: string): string | null {
  const re = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const match = attrString.match(re);
  if (!match) return null;
  const val = match[1] !== undefined ? match[1] : match[2];
  return val ? decodeXmlEntities(val) : '';
}

/**
 * Parses XMLTV date format such as "20260624060000 +0000", "202606240600 +0200", or "20260624060000".
 * Returns null when the timestamp cannot be parsed.
 */
export function parseEPGDate(dateStr: string): Date | null {
  const cleaned = dateStr.trim();
  const match = cleaned.match(
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(?:\s*([+-]\d{2}:?\d{2}|[+-]\d{2}|Z))?$/i
  );
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const hour = parseInt(match[4], 10);
  const minute = parseInt(match[5], 10);
  const second = match[6] ? parseInt(match[6], 10) : 0;
  const tz = match[7];

  if (tz) {
    const utcMs = Date.UTC(year, month, day, hour, minute, second);
    if (tz.toUpperCase() === 'Z') {
      return new Date(utcMs);
    }
    const tzDigits = tz.replace(':', '');
    const sign = tzDigits[0] === '+' ? 1 : -1;
    const tzHours = parseInt(tzDigits.substring(1, 3), 10);
    const tzMinutes = tzDigits.length >= 5 ? parseInt(tzDigits.substring(3, 5), 10) : 0;
    const offsetMs = (tzHours * 60 + tzMinutes) * 60 * 1000 * sign;
    return new Date(utcMs - offsetMs);
  }

  return new Date(year, month, day, hour, minute, second);
}

/**
 * Parses XMLTV EPG listings into an EPGMap keyed by lowercase channel ID and display-name.
 * Works both on the main thread and inside a Web Worker (no DOMParser dependency).
 */
export function parseEPG(xmlContent: string): EPGMap {
  const epgMap: EPGMap = {};
  const channelNames: Record<string, string[]> = {};

  const channelRegex = /<channel\s+([^>]*?)>([\s\S]*?)<\/channel>/gi;
  let match: RegExpExecArray | null;

  while ((match = channelRegex.exec(xmlContent)) !== null) {
    const id = getAttr(match[1], 'id');
    if (!id) continue;
    const inner = match[2];
    const displayRegex = /<display-name[^>]*>([\s\S]*?)<\/display-name>/gi;
    let nameMatch: RegExpExecArray | null;
    while ((nameMatch = displayRegex.exec(inner)) !== null) {
      const display = decodeXmlEntities(nameMatch[1].trim());
      if (display) {
        if (!channelNames[id]) channelNames[id] = [];
        channelNames[id].push(display);
      }
    }
  }

  const progRegex = /<programme\s+([^>]*?)>([\s\S]*?)<\/programme>/gi;
  while ((match = progRegex.exec(xmlContent)) !== null) {
    const attrs = match[1];
    const inner = match[2];

    const startStr = getAttr(attrs, 'start');
    const stopStr = getAttr(attrs, 'stop');
    const channelId = getAttr(attrs, 'channel');
    if (!startStr || !stopStr || !channelId) continue;

    const start = parseEPGDate(startStr);
    const stop = parseEPGDate(stopStr);
    if (!start || !stop) continue;

    const titleMatch = inner.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? decodeXmlEntities(titleMatch[1].trim()) || 'No Title' : 'No Title';

    const descMatch = inner.match(/<desc[^>]*>([\s\S]*?)<\/desc>/i);
    const desc = descMatch ? decodeXmlEntities(descMatch[1].trim()) || null : null;

    const program: EPGProgram = { title, start, stop, desc };

    const keys = new Set<string>([channelId.toLowerCase().trim()]);
    const aliases = channelNames[channelId];
    if (aliases) {
      for (const alias of aliases) {
        keys.add(alias.toLowerCase().trim());
      }
    }

    for (const k of keys) {
      if (!epgMap[k]) epgMap[k] = [];
      epgMap[k].push(program);
    }
  }

  for (const key of Object.keys(epgMap)) {
    epgMap[key].sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  return epgMap;
}

/**
 * Matches a channel to its corresponding EPG program listing.
 */
export function getChannelPrograms(epgData: EPGMap, channel: IPTVChannel): EPGProgram[] | undefined {
  if (channel.tvgId) {
    const key = channel.tvgId.toLowerCase().trim();
    if (epgData[key]) return epgData[key];
  }

  const nameKey = channel.name.toLowerCase().trim();
  if (epgData[nameKey]) return epgData[nameKey];

  return undefined;
}

/**
 * Finds the currently active program for a sorted program list using binary search.
 */
export function getCurrentProgram(
  programs: EPGProgram[] | undefined,
  now: Date = new Date()
): EPGProgram | null {
  if (!programs || programs.length === 0) return null;
  const time = now.getTime();

  let lo = 0;
  let hi = programs.length - 1;
  let candidate = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (programs[mid].start.getTime() <= time) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (candidate !== -1 && time < programs[candidate].stop.getTime()) {
    return programs[candidate];
  }

  return null;
}

/**
 * Finds the next upcoming program for a sorted program list using binary search.
 */
export function getNextProgram(
  programs: EPGProgram[] | undefined,
  now: Date = new Date()
): EPGProgram | null {
  if (!programs || programs.length === 0) return null;
  const time = now.getTime();

  let lo = 0;
  let hi = programs.length - 1;
  let answer = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (programs[mid].start.getTime() >= time) {
      answer = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  return answer !== -1 ? programs[answer] : null;
}

export function formatProgramTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function calculateProgramProgress(
  start: Date,
  stop: Date,
  now: Date = new Date()
): number {
  const startMs = start.getTime();
  const stopMs = stop.getTime();
  if (stopMs === startMs) return 0;
  const percentage = ((now.getTime() - startMs) / (stopMs - startMs)) * 100;
  return Math.min(100, Math.max(0, percentage));
}
