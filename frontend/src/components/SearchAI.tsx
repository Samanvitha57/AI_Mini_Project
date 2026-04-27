import React, { useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { apiClient } from '../api/client';

export const SearchAI = ({ transactions }: { transactions: any[] }) => {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<{role: string, text: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async (e?: React.FormEvent, directQuery?: string) => {
    if (e) e.preventDefault();
    const q = directQuery || query;
    if (!q.trim() || transactions.length === 0) return;

    setHistory(prev => [...prev, { role: 'user', text: q }]);
    setQuery('');
    setIsLoading(true);

    try {
      const res = await apiClient.post('/chat', {
        query: q,
        transactions: transactions
      });
      setHistory(prev => [...prev, { role: 'ai', text: res.data.answer }]);
    } catch (error) {
      setHistory(prev => [...prev, { role: 'ai', text: "Error analyzing data." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPills = ["This month total", "Top category", "Food this week", "Biggest expense", "Month comparison"];

  return (
    <div className="flex flex-col h-full bg-[#2a2a2a] rounded-xl border border-[#3f3f46]">
      <div className="p-4 border-b border-[#3f3f46]">
        <h3 className="font-semibold text-gray-200 text-sm">AI search</h3>
        <p className="text-xs text-gray-400 mt-1">Ask anything about your spending</p>
        
        <div className="flex flex-wrap gap-2 mt-3">
          {quickPills.map(pill => (
            <button 
              key={pill} 
              onClick={() => handleSearch(undefined, pill)}
              className="text-[11px] px-3 py-1 rounded-full bg-transparent border border-[#52525b] text-gray-300 hover:bg-[#3f3f46] transition-colors"
            >
              {pill}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto max-h-[300px] space-y-4">
        {history.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-500 text-sm">
            {transactions.length > 0 ? "" : "Upload transactions to use AI Search."}
          </div>
        ) : (
          history.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-lg p-3 text-sm ${msg.role === 'user' ? 'bg-[#3f3f46] text-white' : 'bg-transparent text-gray-300'}`}>
                {msg.text}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-transparent text-gray-400 p-3">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-[#3f3f46]">
        <form onSubmit={(e) => handleSearch(e)} className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about your expenses..."
            className="w-full bg-[#1c1c1c] border border-[#3f3f46] rounded-lg py-2 pl-3 pr-10 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-gray-400 transition-colors"
            disabled={isLoading || transactions.length === 0}
          />
          <button
            type="submit"
            disabled={isLoading || !query.trim() || transactions.length === 0}
            className="absolute right-1.5 top-1.5 p-1.5 text-gray-400 hover:text-gray-200 disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
