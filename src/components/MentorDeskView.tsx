import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  BookingStatus,
  CreateOfferInput,
  Member,
  SkillCategory,
  SkillLevel,
  SkillSwapState,
} from '../types/skillswap';
import {
  formatSlotDateTime,
  formatTimeRange,
  getMemberById,
  getMentorLeaderboard,
  getOfferAverageRating,
  getOpenFutureSlots,
} from '../engine/skillSwapEngine';
import { getCategoryTagClasses } from '../utils/categoryStyles';

interface MentorDeskViewProps {
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  onCreateOffer: (input: CreateOfferInput) => { ok: boolean; message: string };
  onCompleteBooking: (bookingId: string) => { ok: boolean; message: string };
}

function toLocalDatetimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  state,
  activeMember,
  nowMs,
  onCreateOffer,
  onCompleteBooking,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SkillCategory>(SkillCategory.Programming);
  const [level, setLevel] = useState<SkillLevel>(SkillLevel.Beginner);
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<number>(2);
  const [description, setDescription] = useState('');
  const [slotInput, setSlotInput] = useState<string>(() => {
    const d = new Date(nowMs + 24 * 3600_000);
    d.setHours(15, 0, 0, 0);
    return toLocalDatetimeInputValue(d);
  });
  const [pendingSlotsISO, setPendingSlotsISO] = useState<string[]>([]);
  const [offerFeedback, setOfferFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [bookingFeedback, setBookingFeedback] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  const mentorBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.mentorId === activeMember.id)
      .slice()
      .sort((a, b) => new Date(a.startTimeISO).getTime() - new Date(b.startTimeISO).getTime());
  }, [state.bookings, activeMember.id]);

  const myOffers = useMemo(() => {
    return state.offers.filter((o) => o.mentorId === activeMember.id);
  }, [state.offers, activeMember.id]);

  const leaderboard = useMemo(() => getMentorLeaderboard(state), [state]);

  const handleAddSlot = () => {
    if (!slotInput) {
      setOfferFeedback({ ok: false, message: 'Please choose a date and time for the slot.' });
      return;
    }
    const parsed = new Date(slotInput);
    if (Number.isNaN(parsed.getTime())) {
      setOfferFeedback({ ok: false, message: 'Invalid date/time format.' });
      return;
    }
    const iso = parsed.toISOString();
    if (pendingSlotsISO.includes(iso)) {
      setOfferFeedback({ ok: false, message: 'This exact time slot is already in your list.' });
      return;
    }
    setPendingSlotsISO((prev) =>
      [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime()),
    );
    setOfferFeedback(null);
  };

  const handleQuickAddOffset = (hoursAhead: number) => {
    const d = new Date(nowMs + hoursAhead * 3600_000);
    d.setMinutes(0, 0, 0);
    const iso = d.toISOString();
    if (!pendingSlotsISO.includes(iso)) {
      setPendingSlotsISO((prev) =>
        [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime()),
      );
      setOfferFeedback(null);
    }
  };

  const handleRemoveSlot = (isoToRemove: string) => {
    setPendingSlotsISO((prev) => prev.filter((s) => s !== isoToRemove));
  };

  const handlePublishOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onCreateOffer({
      title,
      description,
      category,
      level,
      durationMinutes,
      creditCost,
      slotStartTimesISO: pendingSlotsISO,
    });
    setOfferFeedback(res);
    if (res.ok) {
      setTitle('');
      setDescription('');
      setPendingSlotsISO([]);
    }
  };

  const handleCompleteClick = (bookingId: string) => {
    const res = onCompleteBooking(bookingId);
    setBookingFeedback(res);
  };

  return (
    <div className="space-y-8">
      {/* Top Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Create Offer Form */}
        <section
          aria-labelledby="create-offer-heading"
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-slate-900/65 p-6 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-orange-400" aria-hidden="true" />
            <h2
              id="create-offer-heading"
              className="text-lg font-extrabold tracking-tight text-white"
            >
              Create New Skill Offer
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Publishing as <strong className="text-indigo-300">{activeMember.name}</strong>. Include at least one future time slot.
          </p>

          <form onSubmit={handlePublishOffer} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="offer-title"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Calculus II Integration Techniques"
                className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-category"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
                >
                  {Object.values(SkillCategory).map((c) => (
                    <option key={c} value={c} className="bg-slate-900">
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
                >
                  {Object.values(SkillLevel).map((l) => (
                    <option key={l} value={l} className="bg-slate-900">
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) as 30 | 60)}
                  className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
                >
                  <option value={30} className="bg-slate-900">30 minutes</option>
                  <option value={60} className="bg-slate-900">60 minutes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-credits"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  Credit Cost (1–5)
                </label>
                <input
                  id="offer-credits"
                  type="number"
                  min={1}
                  max={5}
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 font-mono text-sm tabular-nums text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="offer-description"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                What learners will practice
              </label>
              <textarea
                id="offer-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe topics covered and prerequisites..."
                className="w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
              />
            </div>

            {/* Time Slots Builder */}
            <div className="border-t border-white/10 pt-4">
              <label
                htmlFor="slot-datetime"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Add Time Slots (next 7 days)
              </label>
              <div className="flex gap-2">
                <input
                  id="slot-datetime"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="h-10 flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-2.5 font-mono text-xs text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
                />
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex h-10 items-center gap-1 rounded-xl bg-indigo-500 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:bg-indigo-600 active:scale-95 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Slot</span>
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(4)}
                  className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-200 transition-all hover:bg-indigo-500/25 active:scale-95"
                >
                  +4 hours
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(24)}
                  className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-200 transition-all hover:bg-indigo-500/25 active:scale-95"
                >
                  +1 day
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(48)}
                  className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-200 transition-all hover:bg-indigo-500/25 active:scale-95"
                >
                  +2 days
                </button>
              </div>

              {pendingSlotsISO.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {pendingSlotsISO.map((iso) => (
                    <li
                      key={iso}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2 text-xs text-slate-200"
                    >
                      <span className="font-mono font-semibold tabular-nums">
                        {formatSlotDateTime(iso)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(iso)}
                        aria-label={`Remove slot ${formatSlotDateTime(iso)}`}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-red-500/15 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 text-xs text-slate-400">
                  No time slots added yet (at least 1 required).
                </p>
              )}
            </div>

            {offerFeedback && (
              <div
                role={offerFeedback.ok ? 'status' : 'alert'}
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                  offerFeedback.ok
                    ? 'border-teal-400/35 bg-teal-500/15 text-teal-200'
                    : 'border-red-400/35 bg-red-500/15 text-red-200'
                }`}
              >
                {offerFeedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                )}
                <span className="font-semibold">{offerFeedback.message}</span>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-4 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition-all duration-150 hover:from-orange-600 hover:to-amber-600 active:scale-[0.98]"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              <span>Publish Offer</span>
            </button>
          </form>
        </section>

        {/* Right: Incoming Bookings + Listed Offers */}
        <section
          aria-labelledby="mentor-bookings-heading"
          className="lg:col-span-7 space-y-6"
        >
          <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-6 shadow-xl backdrop-blur-md">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                  <h2
                    id="mentor-bookings-heading"
                    className="text-lg font-extrabold tracking-tight text-white"
                  >
                    Bookings on Your Offers
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Sorted chronologically by start time. Credits transfer to your wallet only after you mark a session Completed.
                </p>
              </div>
              <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-indigo-200">
                {mentorBookings.length} total
              </span>
            </div>

            {bookingFeedback && (
              <div
                role={bookingFeedback.ok ? 'status' : 'alert'}
                className={`mt-4 flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
                  bookingFeedback.ok
                    ? 'border-teal-400/35 bg-teal-500/15 text-teal-200'
                    : 'border-red-400/35 bg-red-500/15 text-red-200'
                }`}
              >
                {bookingFeedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                )}
                <span className="font-semibold">{bookingFeedback.message}</span>
              </div>
            )}

            {mentorBookings.length === 0 ? (
              <p className="mt-6 text-sm text-slate-400">
                No learners have booked your offers yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-white/10">
                {mentorBookings.map((booking) => {
                  const learner = getMemberById(state, booking.learnerId);
                  const hasStarted = nowMs >= new Date(booking.startTimeISO).getTime();

                  const statusBadge =
                    booking.status === BookingStatus.Completed
                      ? {
                          cls: 'border border-emerald-400/30 bg-emerald-500/20 text-emerald-200',
                          icon: CheckCircle2,
                        }
                      : booking.status === BookingStatus.Booked
                        ? {
                            cls: 'border border-amber-400/30 bg-amber-500/20 text-amber-200',
                            icon: Clock,
                          }
                        : {
                            cls: 'border border-red-400/30 bg-red-500/20 text-red-200',
                            icon: XCircle,
                          };
                  const StatusIcon = statusBadge.icon;

                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col gap-3 py-4 first:pt-2 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono font-bold text-slate-200">
                            {booking.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${statusBadge.cls}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{booking.status}</span>
                          </span>
                          <span className="rounded-full border border-teal-400/30 bg-teal-500/15 px-2.5 py-0.5 font-mono font-semibold tabular-nums text-teal-300">
                            +{booking.creditCost} cr
                          </span>
                        </div>

                        <div className="font-bold text-white">{booking.offerTitle}</div>

                        <div className="text-xs text-slate-300">
                          Learner: <strong className="text-white">{learner?.name ?? 'Unknown'}</strong> ·{' '}
                          <span className="tabular-nums text-slate-400">
                            {formatTimeRange(booking.startTimeISO, booking.durationMinutes)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-start gap-1.5 sm:items-end shrink-0">
                        {booking.status === BookingStatus.Booked && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCompleteClick(booking.id)}
                              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                                hasStarted
                                  ? 'bg-teal-500 text-white shadow-md shadow-teal-500/25 hover:bg-teal-400'
                                  : 'border border-amber-400/30 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Mark Completed</span>
                            </button>
                            <span className="text-[11px] font-medium text-slate-400">
                              {hasStarted ? 'Session started — ready' : 'Awaiting start time'}
                            </span>
                          </>
                        )}

                        {booking.status === BookingStatus.Completed && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>+{booking.creditCost} cr credited</span>
                          </span>
                        )}

                        {booking.status === BookingStatus.Cancelled && (
                          <button
                            type="button"
                            onClick={() => handleCompleteClick(booking.id)}
                            className="text-xs font-medium text-red-400 hover:text-red-300"
                          >
                            Cancelled (Cannot complete)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Your Listed Offers */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/65 p-6 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              <h3 className="text-base font-bold text-white">
                Your Listed Offers ({myOffers.length})
              </h3>
            </div>
            <div className="mt-3 divide-y divide-white/10">
              {myOffers.map((offer) => {
                const openCount = getOpenFutureSlots(offer, nowMs).length;
                const { average, count } = getOfferAverageRating(offer);
                return (
                  <div
                    key={offer.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-1 last:pb-0"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-white">{offer.title}</div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 font-semibold ${getCategoryTagClasses(offer.category)}`}
                        >
                          {offer.category}
                        </span>
                        <span>{offer.level}</span>
                        <span aria-hidden="true">·</span>
                        <span>{offer.durationMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold tabular-nums text-teal-400">
                          {offer.creditCost} cr
                        </span>
                      </div>
                    </div>
                    <div className="text-right text-xs tabular-nums">
                      <div className="font-semibold text-slate-200">
                        {openCount} open {openCount === 1 ? 'slot' : 'slots'}
                      </div>
                      <div className="inline-flex items-center gap-1 text-slate-400">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                        <span>{count > 0 ? `${average.toFixed(1)} (${count})` : 'Unrated'}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Top Mentors Leaderboard */}
      <section
        aria-labelledby="leaderboard-heading"
        className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/65 shadow-xl backdrop-blur-md"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <h3 id="leaderboard-heading" className="text-base font-bold text-white">
              Mentor Leaderboard
            </h3>
          </div>
          <span className="text-xs font-medium text-slate-400">
            Ranked by completed teaching sessions
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-slate-950/40 text-xs font-bold text-slate-300">
                <th className="px-6 py-3.5">Rank</th>
                <th className="px-6 py-3.5">Mentor</th>
                <th className="px-6 py-3.5 text-right">Completed Sessions</th>
                <th className="px-6 py-3.5 text-right">Credits Earned</th>
                <th className="px-6 py-3.5 text-right">Average Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {leaderboard.map((row, idx) => (
                <tr key={row.mentor.id} className="hover:bg-white/5">
                  <td className="px-6 py-3.5 font-mono text-xs font-bold tabular-nums text-indigo-400">
                    #{idx + 1}
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="font-semibold text-white">{row.mentor.name}</div>
                    <div className="text-xs text-slate-400">{row.mentor.department}</div>
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono font-bold tabular-nums text-white">
                    {row.completedSessions}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono font-bold tabular-nums text-teal-400">
                    +{row.creditsEarned} cr
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums text-slate-200">
                    {row.ratingCount > 0 ? (
                      <span className="inline-flex items-center justify-end gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {row.averageRating.toFixed(1)} ({row.ratingCount})
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
