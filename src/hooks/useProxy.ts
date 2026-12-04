import { useState, useEffect, useCallback } from 'react';

const DEFAULT_CORS_PROXY = 'https://corsproxy.io/?';

/**
 * Builds a proxied URL, encoding the target when the proxy expects a query parameter
 * so target query strings (such as IPTV auth tokens) are preserved intact.
 */
export function buildProxiedUrl(
  url: string,
  corsProxyUrl: string,
  enabled: boolean
): string {
  if (!enabled) return url;
  const trimmed = corsProxyUrl || DEFAULT_CORS_PROXY;
  if (trimmed.endsWith('?') || trimmed.endsWith('=')) {
    return `${trimmed}${encodeURIComponent(url)}`;
  }
  return `${trimmed}${url}`;
}

export function useProxy() {
  const [useCorsProxy, setUseCorsProxy] = useState<boolean>(() => {
    return localStorage.getItem('neostream_use_cors_proxy') === 'true';
  });

  const [corsProxyUrl, setCorsProxyUrl] = useState<string>(() => {
    return localStorage.getItem('neostream_cors_proxy_url') || DEFAULT_CORS_PROXY;
  });

  useEffect(() => {
    localStorage.setItem('neostream_use_cors_proxy', String(useCorsProxy));
  }, [useCorsProxy]);

  useEffect(() => {
    localStorage.setItem('neostream_cors_proxy_url', corsProxyUrl);
  }, [corsProxyUrl]);

  const applyProxy = useCallback(
    (url: string, forceProxy?: boolean): string => {
      const shouldProxy = forceProxy !== undefined ? forceProxy : useCorsProxy;
      return buildProxiedUrl(url, corsProxyUrl, shouldProxy);
    },
    [useCorsProxy, corsProxyUrl]
  );

  return {
    useCorsProxy,
    setUseCorsProxy,
    corsProxyUrl,
    setCorsProxyUrl,
    applyProxy,
  };
}
