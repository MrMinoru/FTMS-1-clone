import Constants from 'expo-constants';

export type ApiConfiguration =
  | { status: 'missing'; baseUrl: null }
  | { status: 'invalid'; baseUrl: null }
  | { status: 'configured'; baseUrl: string };

function normalizeApiBaseUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());

    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      return null;
    }

    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

function resolveHost(): string | null {
  // 1. Web browser: window.location.hostname
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const webHost = window.location.hostname;
    if (webHost && !['localhost', '127.0.0.1'].includes(webHost)) {
      return webHost;
    }
  }

  // 2. Expo Go / React Native: hostUri (e.g. "192.168.254.100:8081")
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && !['localhost', '127.0.0.1'].includes(host)) {
      return host;
    }
  }

  // 3. Expo linkingUri (e.g. "exp://192.168.254.100:8081")
  if (Constants.linkingUri) {
    try {
      const parsed = new URL(Constants.linkingUri);
      if (parsed.hostname && !['localhost', '127.0.0.1'].includes(parsed.hostname)) {
        return parsed.hostname;
      }
    } catch {
      // ignore
    }
  }

  // 4. Manifest debuggerHost (older Expo Go or dev client)
  const manifest = (Constants as Record<string, unknown>).manifest as
    | { debuggerHost?: string }
    | undefined;
  if (manifest?.debuggerHost) {
    const host = String(manifest.debuggerHost).split(':')[0];
    if (host && !['localhost', '127.0.0.1'].includes(host)) {
      return host;
    }
  }

  return null;
}

export function getApiConfiguration(): ApiConfiguration {
  const configuredValue = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();

  if (!configuredValue) {
    return { status: 'missing', baseUrl: null };
  }

  let baseUrl = normalizeApiBaseUrl(configuredValue);
  if (baseUrl) {
    try {
      const url = new URL(baseUrl);
      if (['10.0.2.2', 'localhost', '127.0.0.1'].includes(url.hostname)) {
        const detectedHost = resolveHost();
        if (detectedHost) {
          url.hostname = detectedHost;
          baseUrl = url.toString().replace(/\/$/, '');
        }
      }
    } catch {
      // keep normalized baseUrl
    }
  }
  return baseUrl
    ? { status: 'configured', baseUrl }
    : { status: 'invalid', baseUrl: null };
}
