import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  List,
  Lock,
  Send,
  Star,
  XCircle,
} from 'lucide-react';
import { Booking, BookingStatus, Member, SkillSwapState } from '../types/skillswap';
import {
  calculateRefundPreview,
  formatTimeRange,
  getMemberById,
} from '../engine/skillSwapEngine';

interface MySessionsViewProps {
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  onCancelBooking: (bookingId: string) => { ok: boolean; message: string };
  onRateBooking: (bookingId: string, score: number, comment: string) => { ok: boolean; message: string };
  onBrowseMarketplace: () => void;
}

export const MySessionsView: React.FC<MySessionsViewProps> = ({
  state,
  activeMember,
  nowMs,
  onCancelBooking,
  onRateBooking,
  onBrowseMarketplace,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [actionFeedback, setActionFeedback] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [ratingDrafts, setRatingDrafts] = useState<
    Record<string, { score: number; comment: string }>
  >({});

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === activeMember.id)
      .slice()
      .sort((a, b) => new Date(a.startTimeISO).getTime() - new Date(b.startTimeISO).getTime());
  }, [state.bookings, activeMember.id]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'ALL') return myBookings;
    return myBookings.filter((b) => b.status === statusFilter);
  }, [myBookings, statusFilter]);

  const upcomingBookedByDay = useMemo(() => {
    const booked = myBookings.filter((b) => b.status === BookingStatus.Booked);
    const groups = new Map<string, Booking[]>();
    for (const b of booked) {
      const dayKey = new Date(b.startTimeISO).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      const existing = groups.get(dayKey) ?? [];
      existing.push(b);
      groups.set(dayKey, existing);
    }
    return Array.from(groups.entries());
  }, [myBookings]);

  const handleCancelClick = (bookingId: string) => {
    const result = onCancelBooking(bookingId);
    setActionFeedback(result);
  };

  const handleRatingSubmit = (bookingId: string) => {
    const draft = ratingDrafts[bookingId] ?? { score: 5, comment: '' };
    const result = onRateBooking(bookingId, draft.score, draft.comment);
    setActionFeedback(result);
  };

  const getDraft = (bookingId: string) => ratingDrafts[bookingId] ?? { score: 5, comment: '' };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            My Sessions — {activeMember.name}
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Track your booked sessions, cancel under the 2-hour rule, and rate completed lessons.
          </p>
        </div>

        {/* View Mode Switch */}
        <div className="flex items-center gap-1 self-start rounded-full border border-white/10 bg-slate-900/75 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 ${
              viewMode === 'list'
                ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/30'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Session List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 ${
              viewMode === 'calendar'
                ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/30'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upcoming Calendar</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {actionFeedback && (
        <div
          role={actionFeedback.ok ? 'status' : 'alert'}
          className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm backdrop-blur-md ${
            actionFeedback.ok
              ? 'border-teal-400/35 bg-teal-500/15 text-teal-200'
              : 'border-red-400/35 bg-red-500/15 text-red-200'
          }`}
        >
          {actionFeedback.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
          )}
          <span className="font-semibold">{actionFeedback.message}</span>
        </div>
      )}

      {viewMode === 'calendar' ? (
        /* Upcoming Calendar View */
        <section
          aria-label="Upcoming sessions calendar"
          className="rounded-2xl border border-white/10 bg-slate-900/65 p-6 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            <h3 className="text-base font-bold text-white">Upcoming Schedule</h3>
          </div>
          {upcomingBookedByDay.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-400">
                No upcoming booked sessions on your calendar.
              </p>
              <button
                type="button"
                onClick={onBrowseMarketplace}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-600 hover:to-amber-600 active:scale-[0.98]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Book a Session</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {upcomingBookedByDay.map(([dayLabel, dayBookings]) => (
                <div
                  key={dayLabel}
                  className="border-t border-white/10 pt-4 first:border-t-0 first:pt-0"
                >
                  <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
                    {dayLabel}
                  </div>
                  <div className="space-y-2.5">
                    {dayBookings.map((b) => {
                      const mentor = getMemberById(state, b.mentorId);
                      return (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-sm"
                        >
                          <div>
                            <div className="font-bold text-white">{b.offerTitle}</div>
                            <div className="text-xs text-slate-300">
                              <span className="font-mono font-semibold text-slate-200">{b.id}</span> · Mentor: {mentor?.name} ·{' '}
                              {formatTimeRange(b.startTimeISO, b.durationMinutes)}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/20 px-3 py-1 font-mono text-xs font-bold tabular-nums text-amber-200">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            <span>{b.creditCost} cr · Booked</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        /* Session List View */
        <div className="space-y-4">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/75 p-1 w-fit backdrop-blur-md">
            {(['ALL', BookingStatus.Booked, BookingStatus.Completed, BookingStatus.Cancelled] as const).map(
              (status) => {
                const active = statusFilter === status;
                const count =
                  status === 'ALL'
                    ? myBookings.length
                    : myBookings.filter((b) => b.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/30'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {status === 'ALL' ? 'All' : status}{' '}
                    <span className="font-mono tabular-nums opacity-85">({count})</span>
                  </button>
                );
              },
            )}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-slate-900/65 px-6 py-12 text-center shadow-lg backdrop-blur-md">
              <h3 className="text-base font-bold text-white">No sessions found</h3>
              <p className="mt-1 text-sm text-slate-400">
                {statusFilter === 'ALL'
                  ? `${activeMember.name} hasn't booked any sessions yet.`
                  : `No ${statusFilter.toLowerCase()} sessions for ${activeMember.name}.`}
              </p>
              <button
                type="button"
                onClick={onBrowseMarketplace}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-600 hover:to-amber-600 active:scale-[0.98]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Explore Marketplace</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => {
                const mentor = getMemberById(state, booking.mentorId);
                const { refundAmount, isFullRefund, hoursRemaining } = calculateRefundPreview(
                  booking,
                  nowMs,
                );
                const draft = getDraft(booking.id);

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
                  <article
                    key={booking.id}
                    className="rounded-2xl border border-white/10 bg-slate-900/65 p-5 shadow-xl backdrop-blur-md transition-all duration-200 hover:border-indigo-400/35"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-2">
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
                            {booking.creditCost} {booking.creditCost === 1 ? 'credit' : 'credits'}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-white">
                          {booking.offerTitle}
                        </h3>

                        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                          <span>Mentor: <strong className="text-white">{mentor?.name ?? 'Unknown'}</strong></span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums text-slate-400">
                            {formatTimeRange(booking.startTimeISO, booking.durationMinutes)}
                          </span>
                        </div>
                      </div>

                      {/* Right Actions */}
                      <div className="flex flex-col items-start gap-2 md:items-end">
                        {booking.status === BookingStatus.Booked && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCancelClick(booking.id)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-red-400/35 bg-red-500/15 px-4 text-sm font-semibold text-red-200 transition-all duration-150 hover:bg-red-500/25 active:scale-[0.98] whitespace-nowrap"
                            >
                              <XCircle className="h-4 w-4" aria-hidden="true" />
                              <span>Cancel Session</span>
                            </button>
                            <span className="text-xs font-medium tabular-nums text-slate-400">
                              {hoursRemaining > 0
                                ? isFullRefund
                                  ? `≥ 2h ahead · Full refund (${refundAmount} cr)`
                                  : `< 2h ahead · 50% floor refund (${refundAmount} cr)`
                                : `Past start time · 50% floor refund (${refundAmount} cr)`}
                            </span>
                          </>
                        )}

                        {booking.status === BookingStatus.Completed && (
                          <button
                            type="button"
                            onClick={() => handleCancelClick(booking.id)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-400 transition-all hover:bg-white/10 active:scale-[0.98] whitespace-nowrap"
                            title="Completed sessions cannot be cancelled"
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Cancel (Not Allowed)</span>
                          </button>
                        )}

                        {booking.status === BookingStatus.Cancelled && (
                          <span className="rounded-full border border-red-400/25 bg-red-500/15 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-red-300">
                            Refunded {booking.refundAmount ?? 0} cr
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Rating Section for Completed Sessions */}
                    {booking.status === BookingStatus.Completed && (
                      <div className="mt-4 border-t border-white/10 pt-4">
                        {booking.rating !== undefined ? (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-sm text-slate-300">
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 font-semibold text-amber-300">
                                <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                                <span className="tabular-nums">Rated {booking.rating}/5</span>
                              </span>
                              {booking.reviewComment && (
                                <span className="text-slate-300">
                                  &ldquo;{booking.reviewComment}&rdquo;
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setActionFeedback(onRateBooking(booking.id, booking.rating ?? 5, ''))
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-200"
                            >
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              <span>Rating Locked</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div>
                              <label
                                htmlFor={`rating-score-${booking.id}`}
                                className="mb-1.5 block text-xs font-semibold text-slate-300"
                              >
                                Rate this session (1–5)
                              </label>
                              <div className="flex items-center gap-1" id={`rating-score-${booking.id}`}>
                                {[1, 2, 3, 4, 5].map((starVal) => (
                                  <button
                                    key={starVal}
                                    type="button"
                                    onClick={() =>
                                      setRatingDrafts((prev) => ({
                                        ...prev,
                                        [booking.id]: { ...draft, score: starVal },
                                      }))
                                    }
                                    aria-label={`Rate ${starVal} out of 5`}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-950/60 transition-all hover:border-amber-400/50 active:scale-90"
                                  >
                                    <Star
                                      className={`h-4 w-4 ${
                                        starVal <= draft.score
                                          ? 'fill-amber-400 text-amber-400'
                                          : 'text-slate-600'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex-1">
                              <label
                                htmlFor={`rating-comment-${booking.id}`}
                                className="mb-1.5 block text-xs font-semibold text-slate-300"
                              >
                                Optional review note
                              </label>
                              <input
                                id={`rating-comment-${booking.id}`}
                                type="text"
                                value={draft.comment}
                                onChange={(e) =>
                                  setRatingDrafts((prev) => ({
                                    ...prev,
                                    [booking.id]: { ...draft, comment: e.target.value },
                                  }))
                                }
                                placeholder="Share brief feedback for your mentor..."
                                className="h-9 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRatingSubmit(booking.id)}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all duration-150 hover:bg-indigo-600 active:scale-[0.98] whitespace-nowrap shrink-0"
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Submit Rating</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
