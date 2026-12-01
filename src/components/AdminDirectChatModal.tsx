import { Send, ShieldCheck, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';

export function AdminDirectChatModal() {
  const {
    user,
    adminChatOpen,
    setAdminChatOpen,
    directMessages,
    sendDirectMessage,
    markThreadRead,
    adminSettings,
    navigate,
  } = useMarketplace();

  const adminName = adminSettings.displayName;
  const adminInitials =
    adminName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'IR';

  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const threadMessages = useMemo(() => {
    if (!user) return [];
    const emailLower = user.email.toLowerCase();
    return directMessages
      .filter((m) => m.userEmail.toLowerCase() === emailLower)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [directMessages, user]);

  useEffect(() => {
    if (adminChatOpen && user) {
      markThreadRead(user.email, 'user');
    }
  }, [adminChatOpen, user, threadMessages.length]);

  useEffect(() => {
    if (adminChatOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [adminChatOpen, threadMessages.length]);

  if (!adminChatOpen) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAdminChatOpen(false);
      navigate('/auth?mode=signin&next=%2Fprofile');
      return;
    }
    if (!draft.trim()) return;
    sendDirectMessage(draft);
    setDraft('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-chat-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full sm:max-w-lg h-[82vh] sm:h-[560px] flex flex-col bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#7A1424] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-[#F8951E] text-[#21252C] font-bold text-sm flex items-center justify-center shrink-0">
              {adminInitials}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 id="admin-chat-title" className="text-sm font-bold truncate">
                  {adminName}
                </h2>
                <ShieldCheck className="w-4 h-4 text-[#F8951E] shrink-0" />
              </div>
              <p className="text-[11px] text-white/80 truncate">
                {adminSettings.supportBio}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAdminChatOpen(false)}
            aria-label="Close Admin chat"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center text-white/80 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F6F7F8] dark:bg-[#0B0F17]">
          <div className="bg-white dark:bg-[#151B26] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Direct line to <span className="font-semibold text-[#7A1424] dark:text-[#F8951E]">{adminName}</span>. Ask about creator publishing approval, product listings, or mobile money payouts.
          </div>

          {threadMessages.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Start a conversation directly with Admin {adminName}.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  'Habari Admin, naomba kukubaliwa kuwa mchapishaji.',
                  'Nahitaji msaada kuhusu bidhaa yangu.',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDraft(prompt)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 hover:border-[#7A1424] cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            threadMessages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-slate-400 mb-1 px-1">
                    {isUser ? user?.name ?? 'You' : `${adminName} (Admin)`}
                  </span>
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#7A1424] text-white rounded-br-sm'
                        : 'bg-white dark:bg-[#151B26] text-[#21252C] dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.body}
                  </div>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="p-3.5 bg-white dark:bg-[#151B26] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Write a message to ${adminName}...`}
            aria-label={`Message to Admin ${adminName}`}
            className="flex-1 h-11 px-4 rounded-xl bg-slate-100/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send message to Admin"
            className="h-11 px-4 rounded-xl bg-[#7A1424] hover:bg-[#5E0E1B] disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
