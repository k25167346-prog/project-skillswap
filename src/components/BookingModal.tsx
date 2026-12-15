import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Star,
  X,
} from 'lucide-react';
import { Member, SkillOffer, SkillSwapState } from '../types/skillswap';
import {
  findOverlappingBooking,
  formatTimeRange,
  getActiveLearnerBookings,
  getMemberBalance,
  getMemberById,
  getOfferAverageRating,
  MAX_ACTIVE_BOOKINGS,
} from '../engine/skillSwapEngine';
import { getCategoryTagClasses } from '../utils/categoryStyles';

interface BookingModalProps {
  offer: SkillOffer;
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  onClose: () => void;
  onBookSlot: (offerId: string, slotId: string) => { ok: boolean; message: string; bookingId?: string };
}

export const BookingModal: React.FC<BookingModalProps> = ({
  offer,
  state,
  activeMember,
  nowMs,
  onClose,
  onBookSlot,
}) => {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(() => {
    const firstOpen = offer.slots
      .slice()
      .sort((a, b) => new Date(a.startTimeISO).getTime() - new Date(b.startTimeISO).getTime())
      .find((s) => s.bookedByBookingId === null && new Date(s.startTimeISO).getTime() > nowMs);
    return firstOpen?.id ?? offer.slots[0]?.id ?? null;
  });

  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    bookingId?: string;
  } | null>(null);

  const mentor = getMemberById(state, offer.mentorId);
  const balance = getMemberBalance(activeMember, state.ledger);
  const activeBookings = getActiveLearnerBookings(state, activeMember.id);
  const { average, count } = getOfferAverageRating(offer);

  const sortedSlots = offer.slots
    .slice()
    .sort((a, b) => new Date(a.startTimeISO).getTime() - new Date(b.startTimeISO).getTime());

  const handleConfirm = () => {
    if (!selectedSlotId) {
      setFeedback({ ok: false, message: 'Please select a time slot first.' });
      return;
    }
    const result = onBookSlot(offer.id, selectedSlotId);
    setFeedback(result);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-slate-900/95 p-6 text-slate-100 shadow-2xl shadow-indigo-950/60 backdrop-blur-xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold ${getCategoryTagClasses(offer.category)}`}
              >
                {offer.category}
              </span>
              <span className="font-medium text-slate-400">
                {offer.level} · {offer.durationMinutes} min
              </span>
              <span className="rounded-full border border-teal-400/30 bg-teal-500/20 px-2.5 py-0.5 font-mono font-bold text-teal-300">
                {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
              </span>
            </div>
            <h2
              id="booking-modal-title"
              className="text-xl font-extrabold tracking-tight text-white"
            >
              {offer.title}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
              <span>Mentor: <strong className="text-white">{mentor?.name}</strong></span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {count > 0 ? `${average.toFixed(1)} (${count})` : 'No ratings yet'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition-all hover:bg-white/15 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Description & Learner Status */}
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-slate-300">
            {offer.description}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-4 py-3 text-xs text-slate-200">
            <span>
              Booking as <strong className="text-indigo-300">{activeMember.name}</strong>
            </span>
            <span className="font-mono tabular-nums">
              Balance: <strong className="text-teal-300">{balance} cr</strong> · Active bookings:{' '}
              <strong>
                {activeBookings.length}/{MAX_ACTIVE_BOOKINGS}
              </strong>
            </span>
          </div>

          {/* Slot Picker */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Available &amp; Scheduled Time Slots
              </h3>
              <span className="text-xs text-slate-400">
                1 learner per slot
              </span>
            </div>

            {sortedSlots.length === 0 ? (
              <p className="text-sm text-slate-400">
                No time slots listed for this offer.
              </p>
            ) : (
              <div className="space-y-2">
                {sortedSlots.map((slot) => {
                  const isTaken = slot.bookedByBookingId !== null;
                  const isPast = new Date(slot.startTimeISO).getTime() <= nowMs;
                  const overlap =
                    !isTaken && !isPast
                      ? findOverlappingBooking(
                          state,
                          activeMember.id,
                          slot.startTimeISO,
                          offer.durationMinutes,
                        )
                      : undefined;
                  const isSelected = selectedSlotId === slot.id;

                  let statusText = 'Available';
                  let statusClass = 'border border-teal-400/30 bg-teal-500/20 text-teal-300';

                  if (isTaken) {
                    statusText = 'Taken';
                    statusClass = 'border border-red-400/30 bg-red-500/20 text-red-300';
                  } else if (isPast) {
                    statusText = 'Past';
                    statusClass = 'border border-white/10 bg-white/10 text-slate-400';
                  } else if (overlap) {
                    statusText = `Overlaps (${overlap.id})`;
                    statusClass = 'border border-amber-400/30 bg-amber-500/20 text-amber-300';
                  }

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setFeedback(null);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all duration-150 active:scale-[0.99] ${
                        isSelected
                          ? 'border-indigo-400 bg-indigo-500/20 shadow-sm shadow-indigo-500/20'
                          : 'border-white/10 bg-slate-950/50 hover:border-indigo-400/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Calendar
                          className={`h-4 w-4 shrink-0 ${isSelected ? 'text-indigo-300' : 'text-slate-400'}`}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-white tabular-nums">
                          {formatTimeRange(slot.startTimeISO, offer.durationMinutes)}
                        </span>
                      </div>

                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${statusClass}`}>
                        {statusText}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Feedback Message */}
          {feedback && (
            <div
              role={feedback.ok ? 'status' : 'alert'}
              className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
                feedback.ok
                  ? 'border-teal-400/35 bg-teal-500/15 text-teal-200'
                  : 'border-red-400/35 bg-red-500/15 text-red-200'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
              )}
              <div className="space-y-1">
                <p className="font-semibold">{feedback.message}</p>
                {feedback.bookingId && (
                  <p className="font-mono text-xs">
                    Confirmation ID: <strong className="text-white">{feedback.bookingId}</strong>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Recent reviews */}
          {offer.ratings.length > 0 && (
            <div className="border-t border-white/10 pt-4">
              <h3 className="mb-2 text-xs font-bold text-slate-300">
                Recent Learner Reviews
              </h3>
              <ul className="space-y-2">
                {offer.ratings.slice(0, 3).map((r) => (
                  <li key={r.id} className="text-xs text-slate-300">
                    <span className="font-semibold text-white">{r.learnerName}</span>{' '}
                    <span className="font-mono font-semibold text-amber-400">
                      ({r.score}/5 ★)
                    </span>
                    {r.comment ? ` — "${r.comment}"` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Credits are deducted on booking and held until completion.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-200 transition-all hover:bg-white/15 active:scale-[0.98] whitespace-nowrap"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Close</span>
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 text-sm font-semibold text-white shadow-md shadow-orange-500/30 transition-all duration-150 hover:from-orange-600 hover:to-amber-600 active:scale-[0.98] whitespace-nowrap"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              <span>Confirm Booking ({offer.creditCost} cr)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
