import React, { useState, useEffect } from 'react';
import { geminiService, PREFERRED_MODELS } from './geminiService';

interface GeminiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApiKeyUpdated?: () => void;
}

const MODEL_LABELS: Record<string, string> = {
  'gemini-2.5-pro': 'gemini-2.5-pro (Pro Reasoning - Recommended for Tech Interviews)',
  'gemini-2.0-pro-exp-02-05': 'gemini-2.0-pro-exp (Deep Technical System Design & Coding)',
  'gemini-2.5-flash': 'gemini-2.5-flash (Fast & Low Latency)',
  'gemini-2.0-flash': 'gemini-2.0-flash (Balanced)',
  'gemini-1.5-pro-latest': 'gemini-1.5-pro (Long Context)',
  'gemini-1.5-flash-latest': 'gemini-1.5-flash (Legacy Fast)',
  'gemini-2.0-flash-lite': 'gemini-2.0-flash-lite (Ultra Lightweight)'
};

export default function GeminiSettingsModal({ isOpen, onClose, onApiKeyUpdated }: GeminiSettingsModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [selectedModel, setSelectedModel] = useState(geminiService.getActiveModel());
  const [testStatus, setTestStatus] = useState<{
    loading: boolean;
    result?: { success: boolean; message: string; modelUsed?: string };
  }>({ loading: false });

  useEffect(() => {
    if (isOpen) {
      setApiKeyInput(geminiService.hasUserKey() ? geminiService.getApiKey() : '');
      setSelectedModel(geminiService.getActiveModel());
      setTestStatus({ loading: false });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    geminiService.setApiKey(apiKeyInput);
    geminiService.setActiveModel(selectedModel);
    if (onApiKeyUpdated) onApiKeyUpdated();
    onClose();
  };

  const handleTestKey = async () => {
    setTestStatus({ loading: true });
    const res = await geminiService.testConnection(apiKeyInput);
    setTestStatus({ loading: false, result: res });
  };

  const handleClearKey = () => {
    setApiKeyInput('');
    geminiService.setApiKey('');
    if (onApiKeyUpdated) onApiKeyUpdated();
    setTestStatus({
      loading: false,
      result: { success: true, message: 'Custom API key removed. Using default key with local fallback.' }
    });
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} className="glass-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.geminiIcon}>✨</div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, fontFamily: 'Outfit' }}>
                Gemini Pro AI Configuration
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: 0 }}>
                Manage API Key, select Pro/Flash reasoning models, and test connection
              </p>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Body */}
        <div style={styles.body}>
          {/* Status Badge */}
          <div style={styles.statusCard}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  backgroundColor: geminiService.hasUserKey() ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))',
                  boxShadow: geminiService.hasUserKey() ? '0 0 10px hsl(var(--accent-emerald))' : '0 0 10px hsl(var(--accent-amber))'
                }} />
                <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  {geminiService.hasUserKey() ? 'Custom Gemini Key Active' : 'Default Key (Shared / Rate Limited)'}
                </span>
              </div>
              <span style={styles.modelBadge}>{selectedModel}</span>
            </div>
            <p style={{ fontSize: '0.775rem', color: 'hsl(var(--text-muted))', marginTop: '6px', lineHeight: '1.4' }}>
              {geminiService.hasUserKey()
                ? 'Your key provides unlimited high-reasoning Gemini Pro questions, real-time follow-ups, and resume insights.'
                : 'Using shared key. If rate limits occur, enter your free API key from Google AI Studio below.'}
            </p>
          </div>

          {/* API Key Input */}
          <div style={styles.formGroup}>
            <label style={styles.label}>
              Google Gemini API Key
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                style={{ marginLeft: '8px', color: 'hsl(var(--accent-secondary))', textDecoration: 'underline', fontSize: '0.75rem' }}
              >
                Get Free Key (AI Studio) ↗
              </a>
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                style={styles.input}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                style={styles.toggleShowBtn}
              >
                {showKey ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {/* Preferred Model */}
          <div style={styles.formGroup}>
            <label style={styles.label}>Preferred Model Architecture</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              style={styles.select}
            >
              {PREFERRED_MODELS.map(m => (
                <option key={m} value={m}>
                  {MODEL_LABELS[m] || m}
                </option>
              ))}
            </select>
          </div>

          {/* Test Connection Button & Status */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
            <button
              className="btn-premium btn-premium-secondary"
              onClick={handleTestKey}
              disabled={testStatus.loading}
              style={{ padding: '8px 14px', fontSize: '0.825rem', flex: 1 }}
            >
              {testStatus.loading ? 'Testing Connection...' : '⚡ Test Key Connection'}
            </button>
            {apiKeyInput && (
              <button
                className="btn-premium btn-premium-secondary"
                onClick={handleClearKey}
                style={{ padding: '8px 14px', fontSize: '0.825rem', borderColor: 'rgba(244, 63, 94, 0.3)', color: 'hsl(var(--accent-rose))' }}
              >
                Clear Key
              </button>
            )}
          </div>

          {testStatus.result && (
            <div style={{
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: testStatus.result.success ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
              border: `1px solid ${testStatus.result.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
              color: testStatus.result.success ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))',
              fontSize: '0.8rem',
              lineHeight: '1.4'
            }}>
              {testStatus.result.message}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div style={styles.footer}>
          <button className="btn-premium btn-premium-secondary" onClick={onClose} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
            Cancel
          </button>
          <button className="btn-premium btn-premium-primary" onClick={handleSave} style={{ padding: '8px 20px', fontSize: '0.85rem' }}>
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    backdropFilter: 'blur(8px)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px'
  },
  modal: {
    maxWidth: '520px',
    width: '100%',
    padding: '28px',
    borderRadius: '20px',
    backgroundColor: '#0c0e14',
    border: '1px solid rgba(139, 92, 246, 0.2)',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
    paddingBottom: '16px'
  },
  geminiIcon: {
    width: '36px',
    height: '36px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, rgba(139,92,246,0.3), rgba(6,182,212,0.3))',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.25rem',
    border: '1px solid rgba(255,255,255,0.1)'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'hsl(var(--text-muted))',
    fontSize: '1.25rem',
    cursor: 'pointer'
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  statusCard: {
    padding: '14px 16px',
    borderRadius: '12px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.06)'
  },
  modelBadge: {
    fontSize: '0.7rem',
    padding: '2px 8px',
    borderRadius: '6px',
    background: 'rgba(6, 182, 212, 0.15)',
    color: 'hsl(var(--accent-secondary))',
    fontWeight: 600
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'hsl(var(--text-muted))',
    display: 'flex',
    alignItems: 'center'
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    paddingRight: '60px',
    borderRadius: '10px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.85rem'
  },
  toggleShowBtn: {
    position: 'absolute',
    right: '10px',
    background: 'none',
    border: 'none',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.75rem',
    cursor: 'pointer',
    padding: '4px 8px'
  },
  select: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '10px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.85rem'
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
    paddingTop: '16px'
  }
};
