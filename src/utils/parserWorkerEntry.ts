import { parseM3U } from './m3uParser.ts';
import { parseEPG } from './epgParser.ts';

interface WorkerRequest {
  type: 'M3U' | 'XMLTV';
  content: string;
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const { type, content } = e.data;

  try {
    if (type === 'M3U') {
      const { channels, epgUrl } = parseM3U(content);
      self.postMessage({ success: true, channels, tvgUrl: epgUrl || '' });
    } else if (type === 'XMLTV') {
      const epgData = parseEPG(content);
      self.postMessage({ success: true, epgData });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Parser failed';
    self.postMessage({ success: false, error: message });
  }
};
