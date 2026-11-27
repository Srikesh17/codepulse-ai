import { useEffect, useRef } from 'react';
import { api } from '../services/api';

export function usePracticeHeartbeat(sessionId) {
  const lastActiveRef = useRef(Date.now());

  useEffect(() => {
    if (!sessionId) return;

    const onActivity = () => {
      lastActiveRef.current = Date.now();
    };

    window.addEventListener('mousemove', onActivity);
    window.addEventListener('keydown', onActivity);

    const intervalId = setInterval(async () => {
      if (document.hidden) return;
      if (Date.now() - lastActiveRef.current > 120000) return;

      try {
        await api.post('/analytics/heartbeat', { sessionId });
      } catch {}
    }, 30000);

    return () => {
      window.removeEventListener('mousemove', onActivity);
      window.removeEventListener('keydown', onActivity);
      clearInterval(intervalId);
    };
  }, [sessionId]);
}