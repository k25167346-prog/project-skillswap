import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AppView, BookingStatus, CreateOfferInput, SkillOffer, SkillSwapState } from './types/skillswap';
import {
  createInitialSeedState,
  loadPersistedState,
  savePersistedState,
} from './data/seedData';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  getActiveLearnerBookings,
  getMemberBalance,
  getMemberById,
  rateBooking,
} from './engine/skillSwapEngine';
import { useGraphicsCapabilities } from './utils/webglSupport';
import { CanvasBoundary } from './three/CanvasBoundary';
import { Header } from './components/Header';
import { LandingBanner } from './components/LandingBanner';
import { MarketplaceView } from './components/MarketplaceView';
import { BookingModal } from './components/BookingModal';
import { WalletView } from './components/WalletView';
import { MySessionsView } from './components/MySessionsView';
import { MentorDeskView } from './components/MentorDeskView';
import { SkillAssistantWidget } from './components/SkillAssistantWidget';

const BookingBurst3D = React.lazy(() => import('./three/BookingBurst3D'));

export default function App() {
  const [state, setState] = useState<SkillSwapState>(() => loadPersistedState());
  const [activeView, setActiveView] = useState<AppView>('marketplace');
  const [inspectedOfferId, setInspectedOfferId] = useState<string | null>(null);
  const [globalNotice, setGlobalNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [burstKey, setBurstKey] = useState<number>(0);
  const [showBurst, setShowBurst] = useState<boolean>(false);
  const [realNowMs, setRealNowMs] = useState<number>(() => Date.now());
  const burstTimerRef = useRef<number | null>(null);

  const gfx = useGraphicsCapabilities();

  const timeOffsetMinutes = state.timeOffsetMinutes ?? 0;
  const simulatedNowMs = realNowMs + timeOffsetMinutes * 60_000;

  // Persist every state mutation immediately to localStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Refresh clock every 15s so live refund previews & start-time guards stay accurate
  useEffect(() => {
    const id = window.setInterval(() => {
      setRealNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
    };
  }, []);

  const triggerBookingBurst = () => {
    if (!gfx.shouldRenderFull3D) return;
    setBurstKey((k) => k + 1);
    setShowBurst(true);
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }
    burstTimerRef.current = window.setTimeout(() => {
      setShowBurst(false);
    }, 2400);
  };

  const activeMember = useMemo(() => {
    return getMemberById(state, state.activeMemberId) ?? state.members[0];
  }, [state]);

  const memberBalances = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of state.members) {
      map[m.id] = getMemberBalance(m, state.ledger);
    }
    return map;
  }, [state.members, state.ledger]);

  const activeBookingsCount = useMemo(
    () => getActiveLearnerBookings(state, activeMember.id).length,
    [state, activeMember.id],
  );

  const mentorPendingCount = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.mentorId === activeMember.id && b.status === BookingStatus.Booked,
      ).length,
    [state.bookings, activeMember.id],
  );

  const inspectedOffer: SkillOffer | undefined = useMemo(
    () => state.offers.find((o) => o.id === inspectedOfferId),
    [state.offers, inspectedOfferId],
  );

  const handleSelectMember = (memberId: string) => {
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
    const nextMember = getMemberById(state, memberId);
    if (nextMember) {
      setGlobalNotice({
        ok: true,
        message: `Switched active member to ${nextMember.name}. Wallet, bookings, and Mentor Desk updated.`,
      });
    }
  };

  const handleUpdateRollNumber = (nextRoll: string) => {
    setState((prev) => ({ ...prev, rollNumber: nextRoll }));
    setGlobalNotice({ ok: true, message: `Roll number updated to ${nextRoll}.` });
  };

  const handleChangeTimeOffset = (nextOffsetMinutes: number) => {
    const clamped = Math.max(0, Math.min(72 * 60, nextOffsetMinutes));
    setRealNowMs(Date.now());
    setState((prev) => ({ ...prev, timeOffsetMinutes: clamped }));
    const label =
      clamped === 0
        ? 'Live real time (0h offset)'
        : `+${Number((clamped / 60).toFixed(1))}h simulated clock`;
    setGlobalNotice({
      ok: true,
      message: `Demo Time Simulator set to ${label}. Refund previews and Mentor Desk start-time checks updated.`,
    });
  };

  const handleResetDemo = () => {
    const now = Date.now();
    setRealNowMs(now);
    const fresh = createInitialSeedState(now);
    setState((prev) => ({ ...fresh, rollNumber: prev.rollNumber, timeOffsetMinutes: 0 }));
    setInspectedOfferId(null);
    setGlobalNotice({
      ok: true,
      message: 'Demo data reset to initial state (5 members, 14 skill offers, live clock, reconciled ledgers).',
    });
  };

  const handleBookSlot = (offerId: string, slotId: string) => {
    const now = Date.now() + timeOffsetMinutes * 60_000;
    const result = bookSession(state, activeMember.id, offerId, slotId, now);
    if (result.ok) {
      setState(result.state);
      setGlobalNotice({ ok: true, message: result.message });
      triggerBookingBurst();
    }
    return {
      ok: result.ok,
      message: result.message,
      bookingId: result.bookingId,
    };
  };

  const handleCancelBooking = (bookingId: string) => {
    const now = Date.now() + timeOffsetMinutes * 60_000;
    const result = cancelBooking(state, activeMember.id, bookingId, now);
    if (result.ok) {
      setState(result.state);
    }
    setGlobalNotice({ ok: result.ok, message: result.message });
    return { ok: result.ok, message: result.message };
  };

  const handleRateBooking = (bookingId: string, score: number, comment: string) => {
    const now = Date.now() + timeOffsetMinutes * 60_000;
    const result = rateBooking(state, activeMember.id, bookingId, score, comment, now);
    if (result.ok) {
      setState(result.state);
    }
    setGlobalNotice({ ok: result.ok, message: result.message });
    return { ok: result.ok, message: result.message };
  };

  const handleCreateOffer = (input: CreateOfferInput) => {
    const now = Date.now() + timeOffsetMinutes * 60_000;
    const result = createOffer(state, activeMember.id, input, now);
    if (result.ok) {
      setState(result.state);
    }
    setGlobalNotice({ ok: result.ok, message: result.message });
    return { ok: result.ok, message: result.message };
  };

  const handleCompleteBooking = (bookingId: string) => {
    const now = Date.now() + timeOffsetMinutes * 60_000;
    const result = completeBooking(state, activeMember.id, bookingId, now);
    if (result.ok) {
      setState(result.state);
    }
    setGlobalNotice({ ok: result.ok, message: result.message });
    return { ok: result.ok, message: result.message };
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0F172A] text-slate-100">
      {/* Ambient Neon Radial Mesh */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(99,102,241,0.14),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(20,184,166,0.10),_transparent_45%)]"
      />

      <div className="relative z-10">
        <Header
          activeView={activeView}
          onSelectView={(view) => {
            setActiveView(view);
            setGlobalNotice(null);
          }}
          members={state.members}
          activeMemberId={activeMember.id}
          onSelectMember={handleSelectMember}
          memberBalances={memberBalances}
          activeBookingCount={activeBookingsCount}
          mentorPendingCount={mentorPendingCount}
        />

        <LandingBanner
          activeMember={activeMember}
          balance={memberBalances[activeMember.id] ?? activeMember.startingCredits}
          activeBookingsCount={activeBookingsCount}
          rollNumber={state.rollNumber}
          timeOffsetMinutes={timeOffsetMinutes}
          simulatedNowMs={simulatedNowMs}
          onChangeTimeOffset={handleChangeTimeOffset}
          onUpdateRollNumber={handleUpdateRollNumber}
          onResetDemo={handleResetDemo}
          onOpenWallet={() => setActiveView('wallet')}
        />

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6" style={{ perspective: '1400px' }}>
          {globalNotice && (
            <div
              role={globalNotice.ok ? 'status' : 'alert'}
              className={`mb-6 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm shadow-lg backdrop-blur-md ${
                globalNotice.ok
                  ? 'border-teal-400/35 bg-teal-500/15 text-teal-200'
                  : 'border-red-400/35 bg-red-500/15 text-red-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {globalNotice.ok ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-teal-300"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                    aria-hidden="true"
                  />
                )}
                <span className="font-semibold">{globalNotice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setGlobalNotice(null)}
                aria-label="Dismiss notification"
                className="rounded-full p-1 opacity-70 transition-opacity hover:opacity-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Smooth 3D Page Transitions */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={
                gfx.prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateY: -8, x: 24, scale: 0.985 }
              }
              animate={{ opacity: 1, rotateY: 0, x: 0, scale: 1 }}
              exit={
                gfx.prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, rotateY: 8, x: -24, scale: 0.985 }
              }
              transition={{ duration: gfx.prefersReducedMotion ? 0.05 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              {activeView === 'marketplace' && (
                <MarketplaceView
                  state={state}
                  activeMember={activeMember}
                  nowMs={simulatedNowMs}
                  onInspectOffer={(offer) => setInspectedOfferId(offer.id)}
                />
              )}

              {activeView === 'wallet' && (
                <WalletView
                  state={state}
                  activeMember={activeMember}
                  onBrowseMarketplace={() => setActiveView('marketplace')}
                />
              )}

              {activeView === 'sessions' && (
                <MySessionsView
                  state={state}
                  activeMember={activeMember}
                  nowMs={simulatedNowMs}
                  onCancelBooking={handleCancelBooking}
                  onRateBooking={handleRateBooking}
                  onBrowseMarketplace={() => setActiveView('marketplace')}
                />
              )}

              {activeView === 'mentor' && (
                <MentorDeskView
                  state={state}
                  activeMember={activeMember}
                  nowMs={simulatedNowMs}
                  onCreateOffer={handleCreateOffer}
                  onCompleteBooking={handleCompleteBooking}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {inspectedOffer && (
          <BookingModal
            offer={inspectedOffer}
            state={state}
            activeMember={activeMember}
            nowMs={simulatedNowMs}
            onClose={() => setInspectedOfferId(null)}
            onBookSlot={handleBookSlot}
          />
        )}

        {/* 3D Booking Success Coin & Confetti Burst */}
        {showBurst && gfx.shouldRenderFull3D && (
          <CanvasBoundary fallback={null}>
            <Suspense fallback={null}>
              <BookingBurst3D burstKey={burstKey} isSoftwareGl={gfx.isSoftwareGl} />
            </Suspense>
          </CanvasBoundary>
        )}

        <footer className="mt-12 border-t border-white/10 bg-[#0F172A]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 pt-6 pb-20 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pb-20">
            <span>
              <strong className="text-indigo-400">SkillSwap</strong> · Peer Skill Exchange &amp; Time-Credit Platform · Roll No:{' '}
              <strong className="font-mono text-teal-300">{state.rollNumber}</strong>
            </span>
            <span>Sample member profiles only · Data saved locally in your browser</span>
          </div>
        </footer>

        <SkillAssistantWidget
          state={state}
          activeMember={activeMember}
          nowMs={simulatedNowMs}
          prefersReducedMotion={gfx.prefersReducedMotion}
          onInspectOffer={(offerId) => setInspectedOfferId(offerId)}
          onNavigateView={(view) => {
            setActiveView(view);
            setGlobalNotice(null);
          }}
        />
      </div>
    </div>
  );
}
