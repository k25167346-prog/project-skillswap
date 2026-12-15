import React, { Suspense, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Pencil,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import { Member } from '../types/skillswap';
import { MAX_ACTIVE_BOOKINGS } from '../engine/skillSwapEngine';
import { useGraphicsCapabilities } from '../utils/webglSupport';
import { CanvasBoundary } from '../three/CanvasBoundary';

const HeroScene3D = React.lazy(() => import('../three/HeroScene3D'));
const CreditCoin3D = React.lazy(() => import('../three/CreditCoin3D'));

interface LandingBannerProps {
  activeMember: Member;
  balance: number;
  activeBookingsCount: number;
  rollNumber: string;
  timeOffsetMinutes: number;
  simulatedNowMs: number;
  onChangeTimeOffset: (nextOffsetMinutes: number) => void;
  onUpdateRollNumber: (nextRoll: string) => void;
  onResetDemo: () => void;
  onOpenWallet: () => void;
}

export const LandingBanner: React.FC<LandingBannerProps> = ({
  activeMember,
  balance,
  activeBookingsCount,
  rollNumber,
  timeOffsetMinutes,
  simulatedNowMs,
  onChangeTimeOffset,
  onUpdateRollNumber,
  onResetDemo,
  onOpenWallet,
}) => {
  const [isEditingRoll, setIsEditingRoll] = useState(false);
  const [rollDraft, setRollDraft] = useState(rollNumber);
  const [confirmReset, setConfirmReset] = useState(false);

  const gfx = useGraphicsCapabilities();

  const handleSaveRoll = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = rollDraft.trim();
    if (cleaned.length > 0) {
      onUpdateRollNumber(cleaned);
      setIsEditingRoll(false);
    }
  };

  const staticHeroFallback = (
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.35),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(20,184,166,0.22),_transparent_50%)]"
    />
  );

  const staticCoinFallback = (
    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-300/70 bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 font-mono text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/30">
      {balance}
    </div>
  );

  return (
    <section
      aria-label="Platform overview and 3D hero"
      className="relative overflow-hidden border-b border-white/10 bg-[#0F172A] text-white"
    >
      {/* Ambient static radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_48%,rgba(99,102,241,0.28),transparent_45%),radial-gradient(circle_at_18%_20%,rgba(20,184,166,0.16),transparent_42%),radial-gradient(circle_at_60%_90%,rgba(249,115,22,0.12),transparent_38%)]"
      />

      {/* Lazy-Loaded 3D Background Scene (skipped on reduced-motion or no-WebGL devices) */}
      {gfx.supportsWebGL && !gfx.prefersReducedMotion && !gfx.isLowEndDevice && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-90"
        >
          <CanvasBoundary fallback={staticHeroFallback}>
            <Suspense fallback={staticHeroFallback}>
              <HeroScene3D
                isSoftwareGl={gfx.isSoftwareGl}
                reducedComplexity={gfx.isMobileViewport}
              />
            </Suspense>
          </CanvasBoundary>
        </div>
      )}

      {/* Readability gradient scrim over left text zone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#0F172A]/95 via-[#0F172A]/75 to-[#0F172A]/30"
      />

      {/* Foreground Semantic Content */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Headline, Mission & Roll Number */}
          <div className="max-w-2xl space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-indigo-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                <span>Peer Skill Exchange &amp; Time-Credit Platform</span>
              </span>

              {!isEditingRoll ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-slate-100 backdrop-blur-md">
                  <span>Roll No:</span>
                  <strong className="font-mono font-bold tracking-wide text-teal-300">
                    {rollNumber}
                  </strong>
                  <button
                    type="button"
                    onClick={() => {
                      setRollDraft(rollNumber);
                      setIsEditingRoll(true);
                    }}
                    className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white transition-all hover:bg-white/25 active:scale-95"
                    title="Edit displayed roll number"
                  >
                    <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </span>
              ) : (
                <form onSubmit={handleSaveRoll} className="inline-flex items-center gap-1.5">
                  <label htmlFor="roll-number-input" className="sr-only">
                    Roll Number
                  </label>
                  <input
                    id="roll-number-input"
                    type="text"
                    value={rollDraft}
                    onChange={(e) => setRollDraft(e.target.value)}
                    placeholder="Enter Roll No"
                    className="h-7 w-36 rounded-full border border-indigo-400/50 bg-slate-900/90 px-3 font-mono text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-teal-500 px-3 text-xs font-semibold text-white shadow-sm transition-all hover:bg-teal-400 active:scale-95"
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Save</span>
                  </button>
                </form>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl [text-wrap:balance] drop-shadow-sm">
              Teach one hour. Learn one hour.{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-teal-300 to-orange-300 bg-clip-text text-transparent">
                Keep every credit honest.
              </span>
            </h1>

            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Every member begins with 10 time credits, can hold up to 3 active bookings, and receives a full refund when cancelling at least 2 hours ahead or 50% rounded down inside 2 hours.
            </p>
          </div>

          {/* Right: 3D Credit Coin Card + Member Info + Reset Demo */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <div className="flex flex-wrap items-center gap-3">
              {/* Glassmorphism Active Member Card */}
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-900/70 px-4 py-3 shadow-lg backdrop-blur-md">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-400/40 bg-indigo-500/20 text-indigo-300">
                  <User className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Active Member
                  </div>
                  <div className="text-sm font-bold text-white">{activeMember.name}</div>
                  <div className="text-[11px] text-slate-300 tabular-nums">
                    {activeMember.department} · {activeBookingsCount}/{MAX_ACTIVE_BOOKINGS} active
                  </div>
                </div>
              </div>

              {/* Rotating 3D Golden Credit Coin + Balance Card */}
              <button
                type="button"
                onClick={onOpenWallet}
                className="group flex items-center gap-3 rounded-2xl border border-teal-400/35 bg-slate-900/75 px-4 py-2.5 text-left text-white shadow-xl shadow-teal-950/30 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300/60 hover:bg-slate-900/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
              >
                <div className="h-14 w-14 shrink-0 flex items-center justify-center">
                  {gfx.shouldRenderFull3D ? (
                    <CanvasBoundary fallback={staticCoinFallback}>
                      <Suspense fallback={staticCoinFallback}>
                        <CreditCoin3D balance={balance} isSoftwareGl={gfx.isSoftwareGl} />
                      </Suspense>
                    </CanvasBoundary>
                  ) : (
                    staticCoinFallback
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                    <Coins className="h-3 w-3" aria-hidden="true" />
                    <span>Credit Balance</span>
                  </div>
                  <div className="font-mono text-2xl font-extrabold tabular-nums text-white">
                    {balance} cr
                  </div>
                </div>
              </button>
            </div>

            {/* Demo Time Simulator + Reset Demo */}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div
                className="flex flex-wrap items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/75 px-3 py-1.5 text-xs backdrop-blur-md"
                title="Shift the demo clock forward to test the 2-hour cancellation cutoff and post-start Mentor Desk completion live"
              >
                <Clock
                  className={`h-3.5 w-3.5 shrink-0 ${
                    timeOffsetMinutes > 0 ? 'text-amber-300' : 'text-teal-300'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-semibold text-slate-300">Demo Clock:</span>
                <span className="font-mono text-[11px] font-bold tabular-nums text-white">
                  {new Date(simulatedNowMs).toLocaleTimeString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <div className="ml-1 flex items-center gap-1">
                  {[
                    { label: 'Live', mins: 0 },
                    { label: '+3.5h', mins: 210 },
                    { label: '+6h', mins: 360 },
                  ].map((preset) => {
                    const active = timeOffsetMinutes === preset.mins;
                    return (
                      <button
                        key={preset.mins}
                        type="button"
                        onClick={() => onChangeTimeOffset(preset.mins)}
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold transition-all active:scale-95 whitespace-nowrap ${
                          active
                            ? preset.mins === 0
                              ? 'bg-teal-500 text-slate-950 shadow-sm'
                              : 'bg-amber-400 text-slate-950 shadow-sm'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => onChangeTimeOffset(timeOffsetMinutes + 60)}
                    className="rounded-full bg-indigo-500/25 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-200 transition-all hover:bg-indigo-500/40 active:scale-95 whitespace-nowrap"
                    title="Advance demo clock by +1 hour"
                  >
                    +1h
                  </button>
                </div>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 text-xs font-semibold text-slate-200 backdrop-blur-md transition-all duration-150 hover:border-white/30 hover:bg-white/20 hover:text-white active:scale-95 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Demo</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemo();
                      setConfirmReset(false);
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-full bg-orange-500 px-3.5 text-xs font-semibold text-white shadow-md shadow-orange-500/30 transition-all hover:bg-orange-600 active:scale-95 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Confirm Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="inline-flex h-9 items-center rounded-full border border-white/15 bg-white/10 px-3 text-xs font-semibold text-slate-200 hover:bg-white/20 active:scale-95 whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
