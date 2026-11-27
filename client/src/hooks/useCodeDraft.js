import { useState, useEffect, useRef, useCallback } from 'react';
import { sessionApi } from '../services/sessionApi';

export function useCodeDraft(sessionId, initialCode, isDemo = false) {
  const [code, setCode] = useState(initialCode || '');
  const [version, setVersion] = useState(0);
  const [saveStatus, setSaveStatus] = useState('idle'); 
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [conflictError, setConflictError] = useState(null);

  const autosaveTimerRef = useRef(null);
  const sessionIdRef = useRef(sessionId);
  const codeRef = useRef(code);
  const versionRef = useRef(version);

  useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);
  useEffect(() => { codeRef.current = code; }, [code]);
  useEffect(() => { versionRef.current = version; }, [version]);

  const flushSave = useCallback(async () => {
    const sid = sessionIdRef.current;
    const currentCode = codeRef.current;
    const currentVersion = versionRef.current;

    if (!sid || isDemo) {
      const key = `codepulse_draft_${sid || 'demo'}`;
      localStorage.setItem(key, currentCode);
      setSaveStatus('saved');
      setLastSavedAt(new Date());
      return;
    }

    setSaveStatus('saving');
    try {
      const res = await sessionApi.saveDraft(sid, currentCode, currentVersion);
      const newVersion = res?.data?.version ?? currentVersion + 1;
      setVersion(newVersion);
      setSaveStatus('saved');
      setLastSavedAt(new Date());
      setConflictError(null);
    } catch (err) {
      if (err.status === 409) {
        setSaveStatus('conflict');
        setConflictError(err.message || 'Draft conflict: another tab may have saved. Reload to sync.');
      } else {
        setSaveStatus('error');
      }
    }
  }, [isDemo]);

  const scheduleAutosave = useCallback(() => {
    clearTimeout(autosaveTimerRef.current);
    setSaveStatus('idle');
    autosaveTimerRef.current = setTimeout(() => {
      flushSave();
    }, 1500);
  }, [flushSave]);

  const handleCodeChange = useCallback((newCode) => {
    setCode(newCode || '');
    scheduleAutosave();
  }, [scheduleAutosave]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        clearTimeout(autosaveTimerRef.current);
        flushSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flushSave]);

  useEffect(() => {
    return () => {
      clearTimeout(autosaveTimerRef.current);
      if (sessionIdRef.current && codeRef.current) {
        flushSave();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDraft = useCallback((draftCode, draftVersion) => {
    setCode(draftCode);
    setVersion(draftVersion ?? 1);
  }, []);

  const resetCode = useCallback(() => {
    setCode(initialCode || '');
    setVersion(0);
    setSaveStatus('idle');
    setConflictError(null);
    clearTimeout(autosaveTimerRef.current);
  }, [initialCode]);

  const saveAttempt = useCallback(async (attemptType = 'manual_snapshot') => {
    const sid = sessionIdRef.current;
    if (!sid || isDemo) return null;
    try {
      const res = await sessionApi.createAttempt(sid, codeRef.current, attemptType);
      return res?.data || null;
    } catch (err) {
      console.warn('Attempt snapshot failed:', err.message);
      return null;
    }
  }, [isDemo]);

  return {
    code,
    version,
    saveStatus,
    lastSavedAt,
    conflictError,
    handleCodeChange,
    loadDraft,
    resetCode,
    saveAttempt,
    flushSave,
  };
}
