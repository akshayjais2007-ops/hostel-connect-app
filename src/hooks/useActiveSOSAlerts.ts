import { useState, useEffect, useRef } from 'react';
import { subscribeToSOSAlerts } from '../services/complaintService';
import { SOSAlert } from '../types';

export function useActiveSOSAlerts() {
  const [alerts, setAlerts] = useState<SOSAlert[]>([]);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const audioContextRef = useRef<AudioContext | null>(null);
  const lastAlertTimestampRef = useRef<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToSOSAlerts((fetchedAlerts) => {
      setAlerts(fetchedAlerts);

      // Check if there is a new Active alert
      const activeAlerts = fetchedAlerts.filter((a) => a.status === 'Active');
      if (activeAlerts.length > 0) {
        const newest = activeAlerts[0];
        if (newest.createdAt !== lastAlertTimestampRef.current) {
          lastAlertTimestampRef.current = newest.createdAt;
          // Trigger audio chime if allowed
          playEmergencyBeep();
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const playEmergencyBeep = () => {
    if (!audioEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new AudioCtx();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Play a serious double warning tone: 880Hz then 587Hz
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();

      osc1.type = 'square';
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.setValueAtTime(587, now + 0.15);
      osc1.frequency.setValueAtTime(880, now + 0.3);

      gain1.gain.setValueAtTime(0.18, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.55);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 0.55);
    } catch {
      // Audio autoplay might be blocked before first user gesture
    }
  };

  const activeAlerts = alerts.filter((a) => a.status === 'Active');
  const acknowledgedAlerts = alerts.filter((a) => a.status === 'Acknowledged');
  const resolvedAlerts = alerts.filter((a) => a.status === 'Resolved');

  return {
    alerts,
    activeAlerts,
    acknowledgedAlerts,
    resolvedAlerts,
    activeCount: activeAlerts.length,
    audioEnabled,
    setAudioEnabled,
    playEmergencyBeep,
  };
}
