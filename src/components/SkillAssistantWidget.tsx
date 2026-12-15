import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AppView, Member, SkillSwapState } from '../types/skillswap';
import {
  answerSkillAssistantQuery,
  AssistantOfferSuggestion,
  readLiveLocalStorageState,
} from '../engine/skillAssistantEngine';
import { getActiveLearnerBookings, getMemberBalance, MAX_ACTIVE_BOOKINGS } from '../engine/skillSwapEngine';
import { getCategoryTagClasses } from '../utils/categoryStyles';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  highlights?: string[];
  offers?: AssistantOfferSuggestion[];
  suggestedView?: { label: string; view: AppView };
}

interface SkillAssistantWidgetProps {
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  prefersReducedMotion: boolean;
  onInspectOffer: (offerId: string) => void;
  onNavigateView: (view: AppView) => void;
}

const QUICK_CHIPS = [
  'Recommend skills for me',
  'Offers under 3 credits',
  'Check my wallet & limits',
  'Explain cancellation rules',
] as const;

function buildWelcomeMessage(state: SkillSwapState, activeMember: Member): ChatMessage {
  const live = readLiveLocalStorageState(state);
  const liveMember = live.members.find((m) => m.id === activeMember.id) ?? activeMember;
  const balance = getMemberBalance(liveMember, live.ledger);
  const activeCount = getActiveLearnerBookings(live, liveMember.id).length;

  return {
    id: 'msg-welcome',
    sender: 'assistant',
    text: `Hello ${liveMember.name}! I'm synced offline with your live browser data (${live.offers.length} offers, ${balance} cr, ${activeCount}/${MAX_ACTIVE_BOOKINGS} active bookings). Ask about mentors, categories, open slots, or tap a quick prompt below.`,
  };
}

export const SkillAssistantWidget: React.FC<SkillAssistantWidgetProps> = ({
  state,
  activeMember,
  nowMs,
  prefersReducedMotion,
  onInspectOffer,
  onNavigateView,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(state, activeMember),
  ]);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const liveSnapshot = useMemo(() => {
    const live = readLiveLocalStorageState(state);
    const liveMember = live.members.find((m) => m.id === activeMember.id) ?? activeMember;
    return {
      memberName: liveMember.name,
      balance: getMemberBalance(liveMember, live.ledger),
      offerCount: live.offers.length,
    };
  }, [state, activeMember]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'msg-welcome') {
        return [buildWelcomeMessage(state, activeMember)];
      }
      return prev;
    });
  }, [state, activeMember]);

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const submitQuery = (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'user',
      text: trimmed,
    };

    const reply = answerSkillAssistantQuery(trimmed, state, nowMs);
    const assistantMsg: ChatMessage = {
      id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'assistant',
      text: reply.text,
      highlights: reply.highlights,
      offers: reply.offers,
      suggestedView: reply.suggestedView,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(input);
  };

  const handleResetChat = () => {
    setMessages([buildWelcomeMessage(state, activeMember)]);
  };

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Offline AI Skill Assistant"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: prefersReducedMotion ? 0.05 : 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex max-h-[min(540px,calc(100vh-6.5rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-indigo-400/35 bg-slate-900/90 text-slate-100 shadow-2xl shadow-indigo-950/75 backdrop-blur-xl sm:w-[400px]"
          >
            {/* Assistant Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-indigo-600/30 via-slate-900/80 to-teal-500/20 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-400/40 bg-indigo-500/25 text-indigo-200 shadow-inner">
                  <Bot className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-white">
                    AI Skill Assistant
                  </h2>
                  <p className="truncate font-mono text-[11px] tabular-nums text-teal-300">
                    {liveSnapshot.memberName} · {liveSnapshot.balance} cr · {liveSnapshot.offerCount} offers
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label="Reset conversation"
                  title="Clear chat history"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Collapse AI Skill Assistant"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Chat Transcript */}
            <div
              ref={scrollContainerRef}
              className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5 text-xs leading-relaxed"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-950/40'
                        : 'border border-white/10 bg-slate-950/65 text-slate-200'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {msg.highlights && msg.highlights.length > 0 && (
                      <ul className="mt-2 space-y-1 border-t border-white/10 pt-2 text-[11px] text-slate-300">
                        {msg.highlights.map((line, idx) => (
                          <li key={idx} className="leading-snug">
                            • {line}
                          </li>
                        ))}
                      </ul>
                    )}

                    {msg.offers && msg.offers.length > 0 && (
                      <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                        {msg.offers.map((item) => (
                          <div
                            key={item.offerId}
                            className="rounded-xl border border-white/10 bg-slate-900/80 p-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-white">
                                  {item.title}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                                  <span>{item.mentorName}</span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${getCategoryTagClasses(item.category)}`}
                                  >
                                    {item.category}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-0.5 tabular-nums text-slate-300">
                                    <Star
                                      className="h-3 w-3 fill-amber-400 text-amber-400"
                                      aria-hidden="true"
                                    />
                                    {item.ratingText}
                                  </span>
                                </div>
                              </div>
                              <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-teal-300">
                                {item.creditCost} cr
                              </span>
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  item.fullyBooked ? 'font-semibold text-red-400' : 'text-slate-300'
                                }`}
                              >
                                <CalendarClock className="h-3 w-3 shrink-0" aria-hidden="true" />
                                {item.fullyBooked
                                  ? 'Fully Booked'
                                  : `${item.openSlotCount} open (${item.nextSlotLabel})`}
                              </span>

                              {!item.fullyBooked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onInspectOffer(item.offerId);
                                    setIsOpen(false);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-orange-500/20 px-2 py-1 font-semibold text-orange-300 transition-colors hover:bg-orange-500/35 hover:text-orange-200 whitespace-nowrap shrink-0"
                                >
                                  <span>{item.isOwnOffer ? 'View Slots' : 'Book Slot'}</span>
                                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.suggestedView && (
                      <div className="mt-2.5 border-t border-white/10 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateView(msg.suggestedView!.view);
                            setIsOpen(false);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/20 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 transition-colors hover:bg-indigo-500/35 whitespace-nowrap"
                        >
                          <span>{msg.suggestedView.label}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick-Action Prompt Chips */}
            <div className="border-t border-white/10 bg-slate-950/50 px-3 pt-2.5 pb-2">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => submitQuery(chip)}
                    className="inline-flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 transition-all hover:border-indigo-400/50 hover:bg-indigo-500/25 active:scale-95 whitespace-nowrap"
                  >
                    <Sparkles className="h-2.5 w-2.5 text-teal-300" aria-hidden="true" />
                    <span>{chip}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Natural Text Query Input */}
            <form
              onSubmit={handleFormSubmit}
              className="flex items-center gap-2 border-t border-white/10 bg-slate-950/75 px-3 py-2.5"
            >
              <label htmlFor="skill-assistant-input" className="sr-only">
                Ask the offline AI Skill Assistant
              </label>
              <input
                ref={inputRef}
                id="skill-assistant-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Search mentors, categories, or slots..."
                className="h-10 flex-1 rounded-xl border border-white/15 bg-slate-900/90 px-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-teal-500 text-white shadow-md shadow-indigo-500/25 transition-all hover:from-indigo-600 hover:to-teal-600 active:scale-95 focus-visible:outline-2 focus-visible:outline-indigo-400"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Sleek Floating Launcher Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          window.setTimeout(() => inputRef.current?.focus(), 60);
        }}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close AI Skill Assistant' : 'Open AI Skill Assistant'}
        className="pointer-events-auto group inline-flex h-12 items-center gap-2.5 rounded-full border border-indigo-400/45 bg-slate-900/85 px-4 text-sm font-bold text-white shadow-2xl shadow-indigo-950/80 backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-400/65 hover:bg-slate-900 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-teal-400 text-white shadow-inner">
          {isOpen ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
        <span className="hidden sm:inline whitespace-nowrap">Skill Assistant</span>
      </button>
    </div>
  );
};
