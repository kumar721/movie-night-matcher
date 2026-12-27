import type { BackendStatus, RuntimeConfig } from '../types';

const RUNTIME_CONFIG_KEY = 'mnm_runtime_config_v1';

export function getRuntimeConfig(): RuntimeConfig {
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as RuntimeConfig;
  } catch {
    return {};
  }
}

export function saveRuntimeConfig(config: RuntimeConfig): void {
  const cleaned: RuntimeConfig = {};
  (Object.keys(config) as (keyof RuntimeConfig)[]).forEach((key) => {
    const val = config[key]?.trim();
    if (val) cleaned[key] = val;
  });
  localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(cleaned));
}

export function clearRuntimeConfig(): void {
  localStorage.removeItem(RUNTIME_CONFIG_KEY);
}

export function getTmdbApiKey(): { key: string | null; source: 'env' | 'runtime' | 'none' } {
  const runtime = getRuntimeConfig();
  if (runtime.tmdbApiKey?.trim()) {
    return { key: runtime.tmdbApiKey.trim(), source: 'runtime' };
  }
  const envKey = import.meta.env.VITE_TMDB_API_KEY?.trim();
  if (envKey) {
    return { key: envKey, source: 'env' };
  }
  return { key: null, source: 'none' };
}

export function getFirebaseConfig(): {
  config: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  } | null;
  source: 'env' | 'runtime' | 'none';
} {
  const runtime = getRuntimeConfig();
  if (runtime.firebaseApiKey && runtime.firebaseProjectId && runtime.firebaseAppId) {
    return {
      source: 'runtime',
      config: {
        apiKey: runtime.firebaseApiKey.trim(),
        authDomain: runtime.firebaseAuthDomain?.trim() || `${runtime.firebaseProjectId.trim()}.firebaseapp.com`,
        projectId: runtime.firebaseProjectId.trim(),
        storageBucket: runtime.firebaseStorageBucket?.trim() || `${runtime.firebaseProjectId.trim()}.appspot.com`,
        messagingSenderId: runtime.firebaseMessagingSenderId?.trim() || '',
        appId: runtime.firebaseAppId.trim(),
      },
    };
  }

  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim();

  if (apiKey && projectId && appId) {
    return {
      source: 'env',
      config: {
        apiKey,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || `${projectId}.firebaseapp.com`,
        projectId,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || `${projectId}.appspot.com`,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
        appId,
      },
    };
  }

  return { config: null, source: 'none' };
}

export function getBackendStatus(): BackendStatus {
  const tmdb = getTmdbApiKey();
  const fb = getFirebaseConfig();
  return {
    tmdbConfigured: Boolean(tmdb.key),
    tmdbSource: tmdb.source,
    firebaseConfigured: Boolean(fb.config),
    firebaseSource: fb.source,
  };
}
