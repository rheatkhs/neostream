export interface IPTVChannel {
  id: string;
  name: string;
  logo: string | null;
  url: string;
  group: string | null;
  tvgId: string | null;
}

export interface ParsedM3U {
  channels: IPTVChannel[];
  epgUrl: string | null;
}

/**
 * Generates a deterministic channel ID so favorites and watch history survive
 * playlist reloads and cache refreshes, while keeping duplicate URLs distinct.
 */
function makeChannelId(tvgId: string | null, url: string, seen: Map<string, number>): string {
  const base = tvgId?.trim() ? `${tvgId.trim()}::${url}` : url;
  const count = (seen.get(base) || 0) + 1;
  seen.set(base, count);
  return count === 1 ? base : `${base}#${count}`;
}

/**
 * Parses standard M3U syntax resiliently to extract channels and EPG URL metadata.
 */
export function parseM3U(content: string): ParsedM3U {
  const lines = content.split(/\r?\n/);
  const channels: IPTVChannel[] = [];
  const seenIds = new Map<string, number>();
  let epgUrl: string | null = null;
  let currentInfo: { name: string; logo: string | null; group: string | null; tvgId: string | null } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line) continue;

    if (line.startsWith('#EXTM3U')) {
      const epgMatch = line.match(/url-tvg="([^"]+)"/i) || line.match(/x-tvg-url="([^"]+)"/i);
      if (epgMatch) {
        epgUrl = epgMatch[1];
      }
      continue;
    }

    if (line.startsWith('#EXTINF:')) {
      const tvgIdMatch = line.match(/tvg-id="([^"]+)"/i);
      const tvgId = tvgIdMatch ? tvgIdMatch[1] : null;

      const logoMatch = line.match(/tvg-logo="([^"]+)"/i) || line.match(/logo="([^"]+)"/i);
      const logo = logoMatch ? logoMatch[1] : null;

      const groupMatch = line.match(/group-title="([^"]+)"/i);
      const group = groupMatch ? groupMatch[1] : null;

      const commaIndex = line.lastIndexOf(',');
      let name = 'Unknown Channel';
      if (commaIndex !== -1) {
        name = line.substring(commaIndex + 1).trim();
      } else {
        const nameMatch = line.match(/tvg-name="([^"]+)"/i);
        if (nameMatch) {
          name = nameMatch[1];
        }
      }

      currentInfo = { name, logo, group, tvgId };
    } else if (!line.startsWith('#')) {
      if (currentInfo) {
        if (/^https?:\/\//i.test(line)) {
          const rawGroup = currentInfo.group?.trim();
          const normalizedGroup = rawGroup ? rawGroup.replace(/;/g, ',') : 'Others';

          channels.push({
            id: makeChannelId(currentInfo.tvgId, line, seenIds),
            name: currentInfo.name || 'Unnamed Channel',
            logo: currentInfo.logo,
            url: line,
            group: normalizedGroup,
            tvgId: currentInfo.tvgId,
          });
        }
        currentInfo = null;
      }
    }
  }

  return {
    channels,
    epgUrl,
  };
}
