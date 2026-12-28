import React, { useState } from 'react';
import { Loader2, Lock, ShieldCheck } from 'lucide-react';
import { loginWithPasscode } from '../lib/api';

interface PasscodeGateProps {
  onUnlocked: () => void;
}

export const PasscodeGate: React.FC<PasscodeGateProps> = ({ onUnlocked }) => {
  const [passcode, setPasscode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passcode.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await loginWithPasscode(trimmed);
      if (res.ok) {
        onUnlocked();
      } else {
        setError(res.error || 'Incorrect passcode. Please try again.');
        setPasscode('');
      }
    } catch {
      setError('Could not reach the server. Please refresh and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#2B1F42] text-[#F7F1E5] flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-[#3A2B52] border-2 border-[#E8C87E]/85 p-7 space-y-5 shadow-lg"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#1B112E] border-2 border-[#E8C87E]/80 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-[#F0D49A]" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#F7F1E5] leading-tight">
              GMNI PRSM
            </h1>
            <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#C4B5FD]">
              Private Career HQ Access
            </p>
          </div>
        </div>

        <p className="text-[0.875rem] text-[#E2D8F2] leading-relaxed">
          Enter your family passcode to unlock lessons, AI copilots, voice coaching, and your saved progress.
        </p>

        <div className="space-y-2">
          <label
            htmlFor="gmni-passcode-input"
            className="block font-mono text-[0.6875rem] uppercase tracking-wider text-[#F0D49A] font-semibold"
          >
            Passcode
          </label>
          <input
            id="gmni-passcode-input"
            type="password"
            autoFocus
            autoComplete="current-password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter passcode..."
            className="w-full rounded-xl bg-[#2E2247] border-2 border-[#E8C87E]/80 px-4 py-3 text-[0.9375rem] text-[#F7F1E5] placeholder-[#A894C9] focus:outline-none focus:border-[#F0D49A]"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-[#4D2A24] border border-red-400/60 px-3.5 py-2.5 text-[0.8125rem] text-red-100">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !passcode.trim()}
          className="w-full min-h-[2.75rem] rounded-xl bg-[#7C4DBE] hover:bg-[#6D3AAE] disabled:opacity-50 border-2 border-[#E8C87E]/90 text-[#F7F1E5] font-semibold text-[0.9375rem] flex items-center justify-center gap-2"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
          <span>{busy ? 'Unlocking...' : 'Unlock GMNI PRSM'}</span>
        </button>

        <div className="pt-2 border-t border-[#E8C87E]/30 flex items-center justify-center gap-2 font-mono text-[0.6875rem] text-[#C4B5FD]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span>100% Cloud Hosted · Nothing Installed on Your PC</span>
        </div>
      </form>
    </div>
  );
};
