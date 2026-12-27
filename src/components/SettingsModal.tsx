import { useState } from 'react';
import { CheckCircle2, Copy, Database, Film, RotateCcw, X } from 'lucide-react';
import { clearRuntimeConfig, getBackendStatus, getRuntimeConfig, saveRuntimeConfig } from '../lib/env';
import { testTmdbKey } from '../services/tmdbService';
import type { RuntimeConfig } from '../types';

interface SettingsModalProps {
  onClose: () => void;
  onConfigChanged: () => void;
}

const ENV_TEMPLATE = `VITE_TMDB_API_KEY=your_tmdb_v3_key_or_read_access_token
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef`;

export function SettingsModal({ onClose, onConfigChanged }: SettingsModalProps) {
  const initial = getRuntimeConfig();
  const status = getBackendStatus();

  const [config, setConfig] = useState<RuntimeConfig>(initial);
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedEnv, setCopiedEnv] = useState(false);

  const handleTestTmdb = async () => {
    setTesting(true);
    setTestMsg(null);
    const res = await testTmdbKey(config.tmdbApiKey ?? '');
    setTestMsg({ ok: res.ok, text: res.message });
    setTesting(false);
  };

  const handleSave = () => {
    saveRuntimeConfig(config);
    onConfigChanged();
    onClose();
  };

  const handleReset = () => {
    clearRuntimeConfig();
    setConfig({});
    onConfigChanged();
  };

  const handleCopyEnv = () => {
    navigator.clipboard?.writeText(ENV_TEMPLATE);
    setCopiedEnv(true);
    window.setTimeout(() => setCopiedEnv(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 600, padding: 24 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.55rem' }}>
              TMDB &amp; Firebase Setup
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              The app runs immediately in Demo Mode. Connect your keys for live posters, streaming availability &amp; multi-device rooms.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
        </div>

        {/* Status pills */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'rgba(11, 12, 16, 0.5)',
              border: `1px solid ${status.tmdbConfigured ? 'rgba(52,211,153,0.4)' : 'var(--border-subtle)'}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.88rem' }}>
              <Film size={15} color={status.tmdbConfigured ? 'var(--mint)' : 'var(--amber-bright)'} />
              TMDB API
            </div>
            <div style={{ fontSize: '0.76rem', color: status.tmdbConfigured ? 'var(--mint)' : 'var(--text-muted)', marginTop: 3 }}>
              {status.tmdbConfigured ? `Connected (${status.tmdbSource})` : 'Using curated demo catalog'}
            </div>
          </div>

          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'rgba(11, 12, 16, 0.5)',
              border: `1px solid ${status.firebaseConfigured ? 'rgba(52,211,153,0.4)' : 'var(--border-subtle)'}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: '0.88rem' }}>
              <Database size={15} color={status.firebaseConfigured ? 'var(--mint)' : 'var(--amber-bright)'} />
              Firebase Firestore
            </div>
            <div style={{ fontSize: '0.76rem', color: status.firebaseConfigured ? 'var(--mint)' : 'var(--text-muted)', marginTop: 3 }}>
              {status.firebaseConfigured ? `Connected (${status.firebaseSource})` : 'Using local BroadcastChannel sync'}
            </div>
          </div>
        </div>

        {/* TMDB */}
        <div style={{ marginBottom: 18 }}>
          <label className="field-label" htmlFor="tmdb-key-input">
            TMDB API Key or Read Access Token
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="tmdb-key-input"
              className="text-input"
              placeholder="Paste v3 key or Bearer token…"
              value={config.tmdbApiKey ?? ''}
              onChange={(e) => setConfig({ ...config, tmdbApiKey: e.target.value })}
            />
            <button type="button" className="btn-secondary" onClick={handleTestTmdb} disabled={testing} style={{ flexShrink: 0 }}>
              {testing ? 'Testing…' : 'Test'}
            </button>
          </div>
          {testMsg && (
            <div style={{ fontSize: '0.78rem', marginTop: 6, color: testMsg.ok ? 'var(--mint)' : '#ff9e9c' }}>
              {testMsg.text}
            </div>
          )}
        </div>

        {/* Firebase */}
        <div style={{ marginBottom: 18 }}>
          <div className="field-label">Firebase Web App Config (Stored in browser localStorage)</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input
              className="text-input"
              style={{ padding: '9px 11px', fontSize: '0.84rem' }}
              placeholder="apiKey"
              value={config.firebaseApiKey ?? ''}
              onChange={(e) => setConfig({ ...config, firebaseApiKey: e.target.value })}
            />
            <input
              className="text-input"
              style={{ padding: '9px 11px', fontSize: '0.84rem' }}
              placeholder="projectId"
              value={config.firebaseProjectId ?? ''}
              onChange={(e) => setConfig({ ...config, firebaseProjectId: e.target.value })}
            />
            <input
              className="text-input"
              style={{ padding: '9px 11px', fontSize: '0.84rem' }}
              placeholder="appId"
              value={config.firebaseAppId ?? ''}
              onChange={(e) => setConfig({ ...config, firebaseAppId: e.target.value })}
            />
            <input
              className="text-input"
              style={{ padding: '9px 11px', fontSize: '0.84rem' }}
              placeholder="authDomain (optional)"
              value={config.firebaseAuthDomain ?? ''}
              onChange={(e) => setConfig({ ...config, firebaseAuthDomain: e.target.value })}
            />
          </div>
        </div>

        {/* Env template */}
        <div
          style={{
            padding: 12,
            borderRadius: 14,
            background: 'rgba(11, 12, 16, 0.72)',
            border: '1px solid var(--border-subtle)',
            marginBottom: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Or configure via .env file
            </span>
            <button type="button" className="btn-ghost" style={{ padding: '3px 8px', fontSize: '0.74rem' }} onClick={handleCopyEnv}>
              {copiedEnv ? <CheckCircle2 size={13} color="var(--mint)" /> : <Copy size={13} />}
              {copiedEnv ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              fontSize: '0.71rem',
              lineHeight: 1.5,
              color: 'var(--text-secondary)',
              overflowX: 'auto',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            }}
          >
            {ENV_TEMPLATE}
          </pre>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
          <button type="button" className="btn-ghost" onClick={handleReset}>
            <RotateCcw size={14} />
            Reset to Demo Mode
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              Save &amp; Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
