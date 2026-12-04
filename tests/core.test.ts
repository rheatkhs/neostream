import test from 'node:test';
import assert from 'node:assert/strict';
import { parseM3U } from '../src/utils/m3uParser.ts';
import {
  parseEPG,
  parseEPGDate,
  getChannelPrograms,
  getCurrentProgram,
  getNextProgram,
} from '../src/utils/epgParser.ts';
import { buildProxiedUrl } from '../src/hooks/useProxy.ts';
import { dbSetWithTTL, dbGetWithTTL, dbGet } from '../src/utils/db.ts';

test('parseM3U extracts metadata, normalizes groups, filters non-HTTP, and keeps IDs deterministic', () => {
  const m3u = [
    '#EXTM3U url-tvg="https://epg.example.com/guide.xml"',
    '#EXTINF:-1 tvg-id="cnn.us" tvg-logo="https://img/cnn.png" group-title="News;World",CNN International',
    'https://stream.example.com/cnn.m3u8',
    '#EXTINF:-1 tvg-name="Fallback Name"',
    'http://stream.example.com/fallback.m3u8',
    '#EXTINF:-1,Invalid RTMP',
    'rtmp://stream.example.com/live',
    '#EXTINF:-1,Duplicate URL',
    'http://stream.example.com/fallback.m3u8',
  ].join('\n');

  const first = parseM3U(m3u);
  const second = parseM3U(m3u);

  assert.equal(first.epgUrl, 'https://epg.example.com/guide.xml');
  assert.equal(first.channels.length, 3);
  assert.equal(first.channels[0].name, 'CNN International');
  assert.equal(first.channels[0].group, 'News,World');
  assert.equal(first.channels[1].name, 'Fallback Name');
  assert.equal(first.channels[1].group, 'Others');
  assert.notEqual(first.channels[1].id, first.channels[2].id);
  assert.deepEqual(
    first.channels.map((c) => c.id),
    second.channels.map((c) => c.id)
  );
});

test('parseEPGDate handles 14-digit, 12-digit, and timezone offsets', () => {
  const utc = parseEPGDate('20260624060000 +0000');
  assert.equal(utc?.toISOString(), '2026-06-24T06:00:00.000Z');

  const plusTwo = parseEPGDate('202606240800 +0200');
  assert.equal(plusTwo?.toISOString(), '2026-06-24T06:00:00.000Z');

  const minusFive = parseEPGDate('20260624010000 -0500');
  assert.equal(minusFive?.toISOString(), '2026-06-24T06:00:00.000Z');

  assert.equal(parseEPGDate('not-a-date'), null);
});

test('parseEPG parses reordered attributes, single quotes, entities, and binary-searches schedule', () => {
  const xml = `
    <tv>
      <channel id="bbc.one">
        <display-name>BBC One</display-name>
      </channel>
      <programme channel='bbc.one' stop="20260624120000 +0000" start="20260624110000 +0000" clumpidx="0/1">
        <title>Midday &amp; News</title>
        <desc>Headlines &quot;live&quot;</desc>
      </programme>
      <programme start="202606240900 +0000" stop="202606241000 +0000" channel="bbc.one">
        <title>Morning Show</title>
      </programme>
    </tv>
  `;

  const epg = parseEPG(xml);
  const channel = {
    id: 'bbc.one::https://example.com/bbc.m3u8',
    name: 'BBC One',
    logo: null,
    url: 'https://example.com/bbc.m3u8',
    group: 'UK',
    tvgId: 'bbc.one',
  };

  const progs = getChannelPrograms(epg, channel);
  assert.equal(progs?.length, 2);
  assert.equal(progs?.[0].title, 'Morning Show');
  assert.equal(progs?.[1].title, 'Midday & News');
  assert.equal(progs?.[1].desc, 'Headlines "live"');

  // Inside first program
  assert.equal(
    getCurrentProgram(progs, new Date('2026-06-24T09:30:00.000Z'))?.title,
    'Morning Show'
  );
  // Gap between 10:00 and 11:00
  assert.equal(getCurrentProgram(progs, new Date('2026-06-24T10:30:00.000Z')), null);
  assert.equal(
    getNextProgram(progs, new Date('2026-06-24T10:30:00.000Z'))?.title,
    'Midday & News'
  );
  // Exact boundary: stop is exclusive, next start is inclusive
  assert.equal(
    getCurrentProgram(progs, new Date('2026-06-24T11:00:00.000Z'))?.title,
    'Midday & News'
  );
  assert.equal(getCurrentProgram(progs, new Date('2026-06-24T12:00:00.000Z')), null);
});

test('buildProxiedUrl encodes query-parameter proxy URLs and preserves direct URLs', () => {
  const target = 'https://iptv.example.com/live.m3u8?token=abc&hd=1';
  assert.equal(buildProxiedUrl(target, 'https://corsproxy.io/?', false), target);
  assert.equal(
    buildProxiedUrl(target, 'https://corsproxy.io/?', true),
    `https://corsproxy.io/?${encodeURIComponent(target)}`
  );
  assert.equal(
    buildProxiedUrl(target, 'https://proxy.example.com/fetch?url=', true),
    `https://proxy.example.com/fetch?url=${encodeURIComponent(target)}`
  );
  assert.equal(
    buildProxiedUrl(target, 'https://proxy.example.com/', true),
    `https://proxy.example.com/${target}`
  );
});

test('dbGetWithTTL returns fresh values and evicts expired entries', async () => {
  const store = new Map<string, unknown>();
  const fakeReq = (exec: () => unknown) => {
    const req: any = { result: undefined, error: null, onsuccess: null, onerror: null, onupgradeneeded: null };
    queueMicrotask(() => {
      try {
        req.result = exec();
        req.onsuccess?.();
      } catch (err) {
        req.error = err;
        req.onerror?.();
      }
    });
    return req;
  };
  const fakeDb = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => {},
    onclose: null,
    transaction: () => ({
      objectStore: () => ({
        put: (val: unknown, key: string) => fakeReq(() => store.set(key, val)),
        get: (key: string) => fakeReq(() => store.get(key)),
        delete: (key: string) => fakeReq(() => store.delete(key)),
      }),
    }),
  };
  (globalThis as any).indexedDB = { open: () => fakeReq(() => fakeDb) };

  await dbSetWithTTL('k1', 'fresh-data');
  assert.equal(await dbGetWithTTL<string>('k1', 60_000), 'fresh-data');

  store.set('k2', { value: 'stale-data', timestamp: Date.now() - 120_000 });
  assert.equal(await dbGetWithTTL<string>('k2', 60_000), null);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(await dbGet('k2'), null);
});
