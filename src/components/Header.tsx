import React from 'react';
import { CalendarCheck, Compass, GraduationCap, UserCheck, Wallet } from 'lucide-react';
import { AppView, Member } from '../types/skillswap';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  members: Member[];
  activeMemberId: string;
  onSelectMember: (memberId: string) => void;
  memberBalances: Record<string, number>;
  activeBookingCount: number;
  mentorPendingCount: number;
}

const NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}[] = [
  { id: 'marketplace', label: 'Marketplace', icon: Compass },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onSelectView,
  members,
  activeMemberId,
  onSelectMember,
  memberBalances,
  activeBookingCount,
  mentorPendingCount,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F172A]/85 shadow-lg shadow-slate-950/40 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('marketplace')}
          className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-white transition-transform duration-150 active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400"
        >
          <span className="bg-gradient-to-r from-indigo-400 via-teal-300 to-orange-400 bg-clip-text text-transparent">
            SkillSwap
          </span>
        </button>

        {/* Desktop Pill Navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const countHint =
              item.id === 'sessions' && activeBookingCount > 0
                ? `${activeBookingCount}`
                : item.id === 'mentor' && mentorPendingCount > 0
                  ? `${mentorPendingCount}`
                  : '';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 ${
                  isActive
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/35'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                <span>{item.label}</span>
                {countHint && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-500/20 text-indigo-300'
                    }`}
                  >
                    {countHint}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Member Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <UserCheck className="hidden h-4 w-4 text-teal-400 sm:block" aria-hidden={true} />
          <label htmlFor="member-switcher" className="sr-only">
            Switch active demo member
          </label>
          <select
            id="member-switcher"
            value={activeMemberId}
            onChange={(e) => onSelectMember(e.target.value)}
            className="h-10 max-w-[200px] sm:max-w-[260px] rounded-full border border-white/15 bg-slate-900/80 px-3.5 text-sm font-semibold text-slate-100 backdrop-blur-md transition-colors hover:border-indigo-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
          >
            {members.map((member) => {
              const bal = memberBalances[member.id] ?? member.startingCredits;
              return (
                <option key={member.id} value={member.id} className="bg-slate-900 text-slate-100">
                  {member.name} ({bal} cr)
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 border-t border-white/10 px-2 py-2"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-full px-2 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
