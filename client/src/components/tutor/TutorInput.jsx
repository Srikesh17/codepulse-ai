import React, { useState } from 'react';
import { Send, Lightbulb } from 'lucide-react';
import Button from '../ui/Button';

export default function TutorInput({
  onSendMessage,
  onRequestHint,
  isLoading = false,
  highestUnlockedLevel = 1,
  currentLevel = 1,
}) {
  const [input, setInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const msg = input.trim();
    setInput('');
    onSendMessage(msg);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="p-3 border-t border-slate-800 bg-dark-950/90 space-y-2 shrink-0">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>Active Hint Level: <strong className="text-emerald-400 font-mono">Level {currentLevel} of 3</strong></span>
        {highestUnlockedLevel < 3 && (
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onRequestHint(highestUnlockedLevel + 1)}
            className="text-emerald-400 hover:text-emerald-300 font-medium underline flex items-center gap-1 disabled:opacity-50"
          >
            <Lightbulb className="w-3 h-3" />
            <span>Unlock Level {highestUnlockedLevel + 1}</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <textarea
          rows={2}
          value={input}
          disabled={isLoading}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question or explain where you are stuck..."
          className="flex-1 bg-dark-900 border border-slate-700/80 rounded-lg p-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"
        />
        <div className="flex flex-col gap-1.5 justify-end">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!input.trim() || isLoading}
            className="h-full px-3"
          >
            <Send className="w-3.5 h-3.5" />
          </Button>
        </div>
      </form>
    </div>
  );
}
