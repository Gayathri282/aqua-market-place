'use client';

import { useState, useRef } from 'react';
import { Phone, PhoneOff, Loader2 } from 'lucide-react';
import { Device } from '@twilio/voice-sdk';

interface CallButtonProps {
  vendorId: string;
  listingId?: string;
  vendorName: string;
}

type CallState = 'idle' | 'connecting' | 'active' | 'ended' | 'error';

export function CallButton({ vendorId, listingId, vendorName }: CallButtonProps) {
  const [state,    setState]    = useState<CallState>('idle');
  const [duration, setDuration] = useState(0);
  const deviceRef  = useRef<Device | null>(null);
  const callRef    = useRef<any>(null);
  const timerRef   = useRef<NodeJS.Timeout | null>(null);

  async function startCall() {
    setState('connecting');
    try {
      const res = await fetch('/api/calls/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendorId, listingId }),
      });
      if (!res.ok) throw new Error();
      const { callId, twilioToken } = await res.json();

      const device = new Device(twilioToken, { logLevel: 1 });
      deviceRef.current = device;
      await device.register();

      const call = await device.connect({ params: { To: vendorId } });
      callRef.current = call;

      call.on('accept', () => {
        setState('active');
        timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
      });
      call.on('disconnect', () => endCall(callId));
      call.on('error', () => { setState('error'); cleanup(); });
    } catch {
      setState('error');
      setTimeout(() => setState('idle'), 3000);
    }
  }

  async function endCall(callId?: string) {
    cleanup();
    if (callId) {
      fetch(`/api/calls/${callId}/end`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duration }),
      }).catch(() => {});
    }
    setState('ended');
    setTimeout(() => setState('idle'), 2000);
  }

  function cleanup() {
    if (timerRef.current) clearInterval(timerRef.current);
    callRef.current?.disconnect?.();
    deviceRef.current?.destroy();
    deviceRef.current = null;
    callRef.current = null;
    setDuration(0);
  }

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  if (state === 'active') {
    return (
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-emerald-700">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-mono text-sm font-bold">{fmt(duration)}</span>
        </div>
        <button
          onClick={() => endCall()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 py-2.5 font-semibold text-white shadow-sm transition-colors hover:bg-red-600 active:bg-red-700"
        >
          <PhoneOff size={16} />
          End Call
        </button>
      </div>
    );
  }

  const label =
    state === 'connecting' ? 'Connecting…' :
    state === 'ended'      ? 'Call Ended'  :
    state === 'error'      ? 'Try Again'   :
    `Call ${vendorName}`;

  return (
    <button
      onClick={startCall}
      disabled={state === 'connecting' || state === 'ended'}
      className="btn-dark flex min-h-11 w-full flex-1 items-center justify-center gap-2.5 text-sm disabled:pointer-events-none disabled:opacity-40"
    >
      {state === 'connecting'
        ? <Loader2 size={17} className="animate-spin" />
        : <Phone size={17} />}
      {label}
    </button>
  );
}
