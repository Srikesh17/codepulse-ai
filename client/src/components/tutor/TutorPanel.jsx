import React, { useRef, useEffect } from 'react';
import { Brain, Sparkles, AlertCircle, RotateCcw } from 'lucide-react';
import TeachingModeSelector from './TeachingModeSelector';
import HintLevelIndicator from './HintLevelIndicator';
import TutorMessage from './TutorMessage';
import TutorLoading from './TutorLoading';
import TutorInput from './TutorInput';
import Button from '../ui/Button';

export default function TutorPanel({ tutor, showHeader = false }) {
  const {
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
  } = tutor;

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = (messageText) => {
    sendRequest({ message: messageText, level: currentLevel, targetMode: mode });
  };

  const handleRequestHintLevel = (targetLevel) => {
    sendRequest({ message: '', level: targetLevel, targetMode: mode });
  };

  return (
    <div className="lg:col-span-3 bg-dark-900 rounded-xl border border-emerald-500/30 flex flex-col overflow-hidden h-full">
      {showHeader && (
        <div className="px-4 py-3 border-b border-slate-800 bg-gradient-to-r from-dark-950 to-dark-900 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-xs text-white">Gemini Socratic Coach</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            <span>Active</span>
          </div>
        </div>
      )}

      <TeachingModeSelector
        mode={mode}
        onChangeMode={setMode}
        disabled={loading}
      />

      <HintLevelIndicator
        highestUnlockedLevel={highestUnlockedLevel}
        currentLevel={currentLevel}
        onSelectLevel={setCurrentLevel}
      />

      <div className="flex-1 p-3 overflow-y-auto space-y-3.5 text-xs min-h-0">
        {messages.map((item) => (
          <TutorMessage key={item.id} item={item} />
        ))}

        {loading && <TutorLoading />}

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="danger" size="sm" onClick={retryLast} leftIcon={<RotateCcw className="w-3 h-3" />}>
              Retry
            </Button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <TutorInput
        onSendMessage={handleSendMessage}
        onRequestHint={handleRequestHintLevel}
        isLoading={loading}
        highestUnlockedLevel={highestUnlockedLevel}
        currentLevel={currentLevel}
      />
    </div>
  );
}
