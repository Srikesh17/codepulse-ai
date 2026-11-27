import { useState, useEffect, useCallback, useRef } from 'react';
import { tutorApi } from '../services/tutorApi';

export function useTutor({ sessionId, currentCode = '', isDemo = false, initialProblem = null }) {
  const [messages, setMessages] = useState([]);
  const [highestUnlockedLevel, setHighestUnlockedLevel] = useState(1);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [mode, setMode] = useState('socratic');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const lastFailedRequestRef = useRef(null);

  useEffect(() => {
    if (!sessionId || isDemo) {
      setMessages([
        {
          id: 'welcome-msg',
          sender: 'tutor',
          hintLevel: 1,
          hint: "Welcome! Tell me where you are stuck, or request a Level 1 guided thinking hint to explore the core invariant.",
          guidingQuestion: "What is the primary constraint or pattern in this problem?",
          concepts: initialProblem?.topics || ['Problem Solving'],
          nextAction: "Read the problem statement and identify input/output relationships.",
          timestamp: 'Ready',
        },
      ]);
      setHighestUnlockedLevel(1);
      setCurrentLevel(1);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    async function loadHistory() {
      try {
        const res = await tutorApi.getHistory(sessionId);
        if (!isMounted) return;

        const data = res?.data;
        const historyItems = data?.history || [];
        const loadedMessages = [];

        historyItems.forEach((item) => {
          if (item.studentMessage) {
            loadedMessages.push({
              id: `stud-${item.id}`,
              sender: 'student',
              text: item.studentMessage,
              timestamp: new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            });
          }
          loadedMessages.push({
            id: item.id,
            sender: 'tutor',
            mode: item.mode,
            hintLevel: item.hintLevel,
            hint: item.hint,
            guidingQuestion: item.guidingQuestion,
            concepts: item.concepts || [],
            nextAction: item.nextAction,
            suspectedIssue: item.suspectedIssue,
            source: item.source,
            timestamp: new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
        });

        if (loadedMessages.length === 0) {
          loadedMessages.push({
            id: 'welcome-msg',
            sender: 'tutor',
            hintLevel: 1,
            hint: "Let's work through this problem together. Tell me where you're stuck, or request a hint to get started.",
            guidingQuestion: "What invariant or condition must be maintained across each iteration?",
            concepts: initialProblem?.topics || ['Problem Solving'],
            nextAction: "Start writing starter logic or ask a conceptual question.",
            timestamp: 'Ready',
          });
        }

        setMessages(loadedMessages);
        const unlocked = data?.highestUnlockedLevel || 1;
        setHighestUnlockedLevel(unlocked);
        setCurrentLevel(unlocked);
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || 'Failed to load tutor history.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadHistory();

    return () => {
      isMounted = false;
    };
  }, [sessionId, isDemo, initialProblem]);

  const sendRequest = useCallback(async ({ message = '', level = currentLevel, targetMode = mode }) => {
    if (!sessionId) return;

    if (message.trim()) {
      setMessages((prev) => [
        ...prev,
        {
          id: `stud-${Date.now()}`,
          sender: 'student',
          text: message.trim(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }

    setLoading(true);
    setError(null);
    lastFailedRequestRef.current = { message, level, targetMode };

    try {
      const res = await tutorApi.requestHint({
        sessionId,
        message,
        code: currentCode,
        hintLevel: level,
        mode: targetMode,
      });

      const data = res?.data;
      if (!data) throw new Error('Empty response received from tutor service.');

      setMessages((prev) => [
        ...prev,
        {
          id: data.id,
          sender: 'tutor',
          mode: data.mode,
          hintLevel: data.hintLevel,
          hint: data.hint,
          guidingQuestion: data.guidingQuestion,
          concepts: data.concepts || [],
          nextAction: data.nextAction,
          suspectedIssue: data.suspectedIssue,
          source: data.source,
          timestamp: new Date(data.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      if (data.highestUnlockedLevel) {
        setHighestUnlockedLevel(data.highestUnlockedLevel);
        setCurrentLevel(data.highestUnlockedLevel);
      }
      lastFailedRequestRef.current = null;
    } catch (err) {
      setError(err.message || 'Failed to generate guidance. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [sessionId, currentCode, currentLevel, mode]);

  const retryLast = useCallback(() => {
    if (lastFailedRequestRef.current) {
      sendRequest(lastFailedRequestRef.current);
    }
  }, [sendRequest]);

  return {
    messages,
    highestUnlockedLevel,
    currentLevel,
    setCurrentLevel,
    mode,
    setMode,
    loading,
    error,
    sendRequest,
    retryLast,
  };
}
