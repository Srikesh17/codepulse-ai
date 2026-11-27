import { useState, useCallback, useRef } from 'react';
import { executionApi } from '../services/executionApi';

export function useExecution(sessionId) {
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [runError, setRunError] = useState(null);
  const latestRequestRef = useRef(null);

  const runCode = useCallback(async (code) => {
    if (!sessionId || running) return;

    const requestId = crypto.randomUUID();
    latestRequestRef.current = requestId;
    setRunning(true);
    setRunError(null);
    setRunResult(null);

    try {
      const res = await executionApi.runCode({
        sessionId,
        code,
        language: 'python',
        requestId,
      });

      if (latestRequestRef.current !== requestId) return;
      setRunResult(res.data);
    } catch (err) {
      if (latestRequestRef.current !== requestId) return;
      setRunError(err.message || 'Execution failed.');
    } finally {
      if (latestRequestRef.current === requestId) {
        setRunning(false);
      }
    }
  }, [sessionId, running]);

  const runCustom = useCallback(async (code, inputArgs) => {
    if (!sessionId || running) return;

    const requestId = crypto.randomUUID();
    latestRequestRef.current = requestId;
    setRunning(true);
    setRunError(null);
    setRunResult(null);

    try {
      const res = await executionApi.runCustom({
        sessionId,
        code,
        inputArgs,
        language: 'python',
        requestId,
      });

      if (latestRequestRef.current !== requestId) return;
      setRunResult(res.data);
    } catch (err) {
      if (latestRequestRef.current !== requestId) return;
      setRunError(err.message || 'Execution failed.');
    } finally {
      if (latestRequestRef.current === requestId) {
        setRunning(false);
      }
    }
  }, [sessionId, running]);

  const clearResults = useCallback(() => {
    setRunResult(null);
    setRunError(null);
  }, []);

  return {
    running,
    runResult,
    runError,
    runCode,
    runCustom,
    clearResults,
  };
}
