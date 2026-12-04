import type { IPTVChannel } from './m3uParser.ts';
import type { EPGMap } from './epgParser.ts';

export type WorkerM3UResult = {
  channels: IPTVChannel[];
  tvgUrl: string;
};

export type WorkerXMLTVResult = {
  epgData: EPGMap;
};

export function runParserInWorker(type: 'M3U', content: string): Promise<WorkerM3UResult>;
export function runParserInWorker(type: 'XMLTV', content: string): Promise<WorkerXMLTVResult>;
export function runParserInWorker(type: 'M3U' | 'XMLTV', content: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parserWorkerEntry.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (e) => {
      worker.terminate();
      if (e.data.success) {
        resolve(e.data);
      } else {
        reject(new Error(e.data.error));
      }
    };

    worker.onerror = (err) => {
      worker.terminate();
      reject(err);
    };

    worker.postMessage({ type, content });
  });
}
