import { useState, useCallback, useRef, useEffect } from 'react';
import { submissionApi } from '../services/submissionApi';

export function useSubmission(sessionId) {
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const latestRequestRef = useRef(null);

  const submitCode = useCallback(async (code) => {
    if (!sessionId || submitting) return;

    const requestId = crypto.randomUUID();
    latestRequestRef.current = requestId;
    setSubmitting(true);
    setSubmitError(null);
    setSubmitResult(null);

    try {
      const res = await submissionApi.submit({
        sessionId,
        code,
        language: 'python',
        requestId,
      });

      if (latestRequestRef.current !== requestId) return;
      setSubmitResult(res.data);
      await loadHistory();
    } catch (err) {
      if (latestRequestRef.current !== requestId) return;
      setSubmitError(err.message || 'Submission failed.');
    } finally {
      if (latestRequestRef.current === requestId) {
        setSubmitting(false);
      }
    }
  }, [sessionId, submitting]);

  const loadHistory = useCallback(async () => {
    if (!sessionId) return;
    setLoadingHistory(true);
    try {
      const res = await submissionApi.getSessionSubmissions(sessionId);
      setSubmissions(res.data || []);
    } catch {
      setSubmissions([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (sessionId) loadHistory();
  }, [sessionId, loadHistory]);

  const clearSubmitResult = useCallback(() => {
    setSubmitResult(null);
    setSubmitError(null);
  }, []);

  return {
    submitting,
    submitResult,
    submitError,
    submissions,
    loadingHistory,
    submitCode,
    loadHistory,
    clearSubmitResult,
  };
}
