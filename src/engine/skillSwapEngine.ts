import {
  ActionResult,
  Booking,
  BookingStatus,
  CreateOfferInput,
  LedgerEntry,
  LedgerEntryType,
  Member,
  Rating,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from '../types/skillswap';

export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const STARTING_CREDITS = 10;

export function getMemberById(state: SkillSwapState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getMemberLedger(state: SkillSwapState, memberId: string): LedgerEntry[] {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => new Date(b.timestampISO).getTime() - new Date(a.timestampISO).getTime());
}

/**
 * Computes live credit balance strictly from starting credits + sum of ledger entries.
 * This guarantees the wallet balance and transaction ledger can never disagree.
 */
export function getMemberBalance(member: Member, ledger: LedgerEntry[]): number {
  const netDelta = ledger
    .filter((entry) => entry.memberId === member.id)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return member.startingCredits + netDelta;
}

export function getActiveLearnerBookings(state: SkillSwapState, learnerId: string): Booking[] {
  return state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === BookingStatus.Booked,
  );
}

export function getOfferAverageRating(offer: SkillOffer): { average: number; count: number } {
  if (offer.ratings.length === 0) {
    return { average: 0, count: 0 };
  }
  const total = offer.ratings.reduce((sum, r) => sum + r.score, 0);
  return {
    average: Number((total / offer.ratings.length).toFixed(1)),
    count: offer.ratings.length,
  };
}

export function getOpenFutureSlots(offer: SkillOffer, nowMs: number = Date.now()): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.bookedByBookingId === null && new Date(slot.startTimeISO).getTime() > nowMs)
    .sort((a, b) => new Date(a.startTimeISO).getTime() - new Date(b.startTimeISO).getTime());
}

export function isOfferFullyBooked(offer: SkillOffer, nowMs: number = Date.now()): boolean {
  return getOpenFutureSlots(offer, nowMs).length === 0;
}

export function doIntervalsOverlap(
  startA: number,
  durationAMinutes: number,
  startB: number,
  durationBMinutes: number,
): boolean {
  const endA = startA + durationAMinutes * 60 * 1000;
  const endB = startB + durationBMinutes * 60 * 1000;
  return startA < endB && startB < endA;
}

export function findOverlappingBooking(
  state: SkillSwapState,
  learnerId: string,
  slotStartISO: string,
  durationMinutes: number,
): Booking | undefined {
  const targetStart = new Date(slotStartISO).getTime();
  const activeBookings = getActiveLearnerBookings(state, learnerId);
  return activeBookings.find((b) =>
    doIntervalsOverlap(
      targetStart,
      durationMinutes,
      new Date(b.startTimeISO).getTime(),
      b.durationMinutes,
    ),
  );
}

export function formatSlotDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeRange(startISO: string, durationMinutes: number): string {
  const start = new Date(startISO);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const datePart = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const startTime = start.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTime = end.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart}, ${startTime} – ${endTime}`;
}

export function calculateRefundPreview(
  booking: Booking,
  nowMs: number = Date.now(),
): { refundAmount: number; isFullRefund: boolean; hoursRemaining: number } {
  const startMs = new Date(booking.startTimeISO).getTime();
  const msRemaining = startMs - nowMs;
  const isFullRefund = msRemaining >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);
  return {
    refundAmount,
    isFullRefund,
    hoursRemaining: msRemaining / (60 * 60 * 1000),
  };
}

/**
 * Module C: Session Booking with all 5 validation guards
 */
export function bookSession(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now(),
): ActionResult {
  const learner = getMemberById(state, learnerId);
  if (!learner) {
    return { ok: false, message: 'Selected member account was not found.', state };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, message: 'Skill offer could not be found.', state };
  }

  // Block 5: Self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      message: 'Self-booking is not allowed: you cannot book your own skill offer.',
      state,
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, message: 'Selected time slot does not exist.', state };
  }

  // Block 2a: Slot already taken
  if (slot.bookedByBookingId !== null) {
    return {
      ok: false,
      message: 'Slot unavailable: this time slot has already been booked by another learner.',
      state,
    };
  }

  // Block 2b: Slot in the past
  const slotStartMs = new Date(slot.startTimeISO).getTime();
  if (slotStartMs <= nowMs) {
    return {
      ok: false,
      message: 'Slot unavailable: this time slot is in the past and can no longer be booked.',
      state,
    };
  }

  // Block 3: Maximum 3 active bookings
  const activeBookings = getActiveLearnerBookings(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      message: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings, which is the maximum allowed.`,
      state,
    };
  }

  // Block 4: Overlapping session time
  const overlapping = findOverlappingBooking(
    state,
    learnerId,
    slot.startTimeISO,
    offer.durationMinutes,
  );
  if (overlapping) {
    return {
      ok: false,
      message: `Time conflict: this slot overlaps with your existing booking "${overlapping.offerTitle}" (${formatTimeRange(overlapping.startTimeISO, overlapping.durationMinutes)}).`,
      state,
    };
  }

  // Block 1: Insufficient credits
  const currentBalance = getMemberBalance(learner, state.ledger);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      message: `Insufficient credits: "${offer.title}" costs ${offer.creditCost} credits, but your current balance is ${currentBalance} credits.`,
      state,
    };
  }

  // All 5 checks passed — execute atomic booking + ledger debit
  const bookingSeq = state.nextBookingSeq;
  const bookingId = `BK-${String(bookingSeq).padStart(4, '0')}`;
  const nowISO = new Date(nowMs).toISOString();

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: learner.id,
    mentorId: offer.mentorId,
    offerTitle: offer.title,
    startTimeISO: slot.startTimeISO,
    durationMinutes: offer.durationMinutes,
    creditCost: offer.creditCost,
    status: BookingStatus.Booked,
    createdAtISO: nowISO,
  };

  const newLedgerEntry: LedgerEntry = {
    id: `LED-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: learner.id,
    type: LedgerEntryType.Booking,
    amount: -offer.creditCost,
    bookingId,
    offerTitle: offer.title,
    note: `Booked ${offer.durationMinutes}-min session (${formatSlotDateTime(slot.startTimeISO)})`,
    timestampISO: nowISO,
  };

  const nextOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === slot.id ? { ...s, bookedByBookingId: bookingId } : s,
          ),
        }
      : o,
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: [newBooking, ...state.bookings],
    ledger: [newLedgerEntry, ...state.ledger],
    nextBookingSeq: bookingSeq + 1,
  };

  const newBalance = currentBalance - offer.creditCost;

  return {
    ok: true,
    bookingId,
    message: `Booking confirmed (${bookingId}) for "${offer.title}". ${offer.creditCost} credits deducted; remaining balance: ${newBalance} credits.`,
    state: nextState,
  };
}

/**
 * Module D: Cancel a Booked session with the 2-hour refund rule
 */
export function cancelBooking(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  nowMs: number = Date.now(),
): ActionResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, message: 'Booking not found.', state };
  }

  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      message: 'Only the learner who made this booking can cancel it.',
      state,
    };
  }

  if (booking.status !== BookingStatus.Booked) {
    return {
      ok: false,
      message: `Cannot cancel: this session is already ${booking.status}.`,
      state,
    };
  }

  const { refundAmount, isFullRefund } = calculateRefundPreview(booking, nowMs);
  const nowISO = new Date(nowMs).toISOString();

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: BookingStatus.Cancelled,
          cancelledAtISO: nowISO,
          refundAmount,
        }
      : b,
  );

  // Reopen the slot
  const nextOffers = state.offers.map((o) =>
    o.id === booking.offerId
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId ? { ...s, bookedByBookingId: null } : s,
          ),
        }
      : o,
  );

  const refundRuleLabel = isFullRefund
    ? 'Full refund (cancelled >= 2h before start)'
    : '50% refund rounded down (cancelled < 2h before start)';

  const refundLedgerEntry: LedgerEntry = {
    id: `LED-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: learnerId,
    type: LedgerEntryType.Refund,
    amount: refundAmount,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    note: refundRuleLabel,
    timestampISO: nowISO,
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: nextBookings,
    ledger: [refundLedgerEntry, ...state.ledger],
  };

  return {
    ok: true,
    bookingId: booking.id,
    message: `Booking ${booking.id} cancelled. ${refundAmount} credit${refundAmount === 1 ? '' : 's'} refunded (${refundRuleLabel}). Time slot is now open again.`,
    state: nextState,
  };
}

/**
 * Module E: Mentor marks a Booked session as Completed (only after start time)
 */
export function completeBooking(
  state: SkillSwapState,
  mentorId: string,
  bookingId: string,
  nowMs: number = Date.now(),
): ActionResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, message: 'Booking not found.', state };
  }

  if (booking.mentorId !== mentorId) {
    return {
      ok: false,
      message: 'Only the mentor of this offer can mark the session completed.',
      state,
    };
  }

  if (booking.status === BookingStatus.Cancelled) {
    return {
      ok: false,
      message: 'Cannot complete a Cancelled session.',
      state,
    };
  }

  if (booking.status === BookingStatus.Completed) {
    return {
      ok: false,
      message: 'This session has already been marked as Completed.',
      state,
    };
  }

  const startMs = new Date(booking.startTimeISO).getTime();
  if (nowMs < startMs) {
    const minsRemaining = Math.ceil((startMs - nowMs) / 60000);
    const timeText =
      minsRemaining >= 60
        ? `${Math.floor(minsRemaining / 60)}h ${minsRemaining % 60}m`
        : `${minsRemaining}m`;
    return {
      ok: false,
      message: `Cannot complete yet: this session has not started (starts in ${timeText} at ${formatSlotDateTime(booking.startTimeISO)}).`,
      state,
    };
  }

  const nowISO = new Date(nowMs).toISOString();
  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: BookingStatus.Completed,
          completedAtISO: nowISO,
        }
      : b,
  );

  const earningEntry: LedgerEntry = {
    id: `LED-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: mentorId,
    type: LedgerEntryType.Earning,
    amount: booking.creditCost,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    note: `Earned for teaching session ${booking.id}`,
    timestampISO: nowISO,
  };

  const nextState: SkillSwapState = {
    ...state,
    bookings: nextBookings,
    ledger: [earningEntry, ...state.ledger],
  };

  return {
    ok: true,
    bookingId: booking.id,
    message: `Session ${booking.id} marked Completed. +${booking.creditCost} credits added to your wallet.`,
    state: nextState,
  };
}

/**
 * Module D: Rate a Completed session once (1 to 5)
 */
export function rateBooking(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  score: number,
  comment: string,
  nowMs: number = Date.now(),
): ActionResult {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, message: 'Booking not found.', state };
  }

  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      message: 'Only the learner who attended the session can submit a rating.',
      state,
    };
  }

  if (booking.status !== BookingStatus.Completed) {
    return {
      ok: false,
      message: 'You can only rate a session after it has been marked Completed.',
      state,
    };
  }

  if (booking.rating !== undefined) {
    return {
      ok: false,
      message: 'Rating blocked: you have already rated this completed session.',
      state,
    };
  }

  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return {
      ok: false,
      message: 'Rating must be a whole number between 1 and 5.',
      state,
    };
  }

  const learner = getMemberById(state, learnerId);
  const trimmedComment = comment.trim();
  const nowISO = new Date(nowMs).toISOString();

  const newRating: Rating = {
    id: `RAT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    bookingId: booking.id,
    learnerId,
    learnerName: learner?.name ?? 'Member',
    score,
    comment: trimmedComment,
    createdAtISO: nowISO,
  };

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          rating: score,
          reviewComment: trimmedComment,
        }
      : b,
  );

  const nextOffers = state.offers.map((o) =>
    o.id === booking.offerId
      ? {
          ...o,
          ratings: [newRating, ...o.ratings],
        }
      : o,
  );

  const nextState: SkillSwapState = {
    ...state,
    offers: nextOffers,
    bookings: nextBookings,
  };

  return {
    ok: true,
    bookingId: booking.id,
    message: `Thank you! Rated "${booking.offerTitle}" ${score}/5 stars. Offer rating updated.`,
    state: nextState,
  };
}

/**
 * Module E: Create a new skill offer with validation
 */
export function createOffer(
  state: SkillSwapState,
  mentorId: string,
  input: CreateOfferInput,
  nowMs: number = Date.now(),
): ActionResult {
  const mentor = getMemberById(state, mentorId);
  if (!mentor) {
    return { ok: false, message: 'Active mentor account was not found.', state };
  }

  const title = input.title.trim();
  if (title.length < 3) {
    return {
      ok: false,
      message: 'Please enter a descriptive skill title (at least 3 characters).',
      state,
    };
  }

  const description = input.description.trim();
  if (description.length < 10) {
    return {
      ok: false,
      message: 'Please enter a brief session description (at least 10 characters).',
      state,
    };
  }

  if (!Object.values(SkillCategory).includes(input.category)) {
    return { ok: false, message: 'Please select a valid category.', state };
  }

  if (!Object.values(SkillLevel).includes(input.level)) {
    return { ok: false, message: 'Please select a valid skill level.', state };
  }

  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    return { ok: false, message: 'Duration must be either 30 or 60 minutes.', state };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return {
      ok: false,
      message: 'Credit cost must be an integer between 1 and 5 credits.',
      state,
    };
  }

  if (!input.slotStartTimesISO || input.slotStartTimesISO.length === 0) {
    return {
      ok: false,
      message: 'Please add at least one future time slot before publishing your offer.',
      state,
    };
  }

  const maxWindowMs = nowMs + 8 * 24 * 60 * 60 * 1000;
  const seenTimes = new Set<number>();
  const validatedSlots: TimeSlot[] = [];

  for (let i = 0; i < input.slotStartTimesISO.length; i++) {
    const rawISO = input.slotStartTimesISO[i];
    const parsedMs = new Date(rawISO).getTime();
    if (Number.isNaN(parsedMs)) {
      return {
        ok: false,
        message: 'One of the selected time slots has an invalid date or time.',
        state,
      };
    }
    if (parsedMs <= nowMs) {
      return {
        ok: false,
        message: 'All time slots for a new offer must be in the future.',
        state,
      };
    }
    if (parsedMs > maxWindowMs) {
      return {
        ok: false,
        message: 'Time slots should be scheduled within the next 7 days.',
        state,
      };
    }
    if (seenTimes.has(parsedMs)) {
      return {
        ok: false,
        message: 'Duplicate time slots are not allowed on the same offer.',
        state,
      };
    }
    seenTimes.add(parsedMs);
    validatedSlots.push({
      id: `slot-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      startTimeISO: new Date(parsedMs).toISOString(),
      bookedByBookingId: null,
    });
  }

  validatedSlots.sort(
    (a, b) => new Date(a.startTimeISO).getTime() - new Date(b.startTimeISO).getTime(),
  );

  const newOffer: SkillOffer = {
    id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    description,
    mentorId,
    category: input.category,
    level: input.level,
    durationMinutes: input.durationMinutes,
    creditCost: input.creditCost,
    slots: validatedSlots,
    ratings: [],
    createdAtISO: new Date(nowMs).toISOString(),
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: [newOffer, ...state.offers],
  };

  return {
    ok: true,
    message: `Offer "${title}" published with ${validatedSlots.length} open time slot${validatedSlots.length === 1 ? '' : 's'}.`,
    state: nextState,
  };
}

/**
 * Optional Enhancement: Personalized recommendations based on categories booked before
 */
export function getRecommendedOffers(
  state: SkillSwapState,
  memberId: string,
  nowMs: number = Date.now(),
): { offer: SkillOffer; reason: string }[] {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));
  const bookedCategories = new Map<SkillCategory, number>();

  for (const b of memberBookings) {
    const offer = state.offers.find((o) => o.id === b.offerId);
    if (offer) {
      bookedCategories.set(offer.category, (bookedCategories.get(offer.category) ?? 0) + 1);
    }
  }

  const eligibleOffers = state.offers.filter(
    (o) =>
      o.mentorId !== memberId &&
      !bookedOfferIds.has(o.id) &&
      !isOfferFullyBooked(o, nowMs),
  );

  if (bookedCategories.size === 0) {
    // Recommend top-rated open offers
    return eligibleOffers
      .slice()
      .sort((a, b) => getOfferAverageRating(b).average - getOfferAverageRating(a).average)
      .slice(0, 3)
      .map((offer) => ({
        offer,
        reason: 'Top rated peer skill',
      }));
  }

  return eligibleOffers
    .filter((o) => bookedCategories.has(o.category))
    .sort((a, b) => {
      const catScoreDiff =
        (bookedCategories.get(b.category) ?? 0) - (bookedCategories.get(a.category) ?? 0);
      if (catScoreDiff !== 0) return catScoreDiff;
      return getOfferAverageRating(b).average - getOfferAverageRating(a).average;
    })
    .slice(0, 3)
    .map((offer) => ({
      offer,
      reason: `Matches your interest in ${offer.category}`,
    }));
}

export interface MentorLeaderboardRow {
  mentor: Member;
  completedSessions: number;
  creditsEarned: number;
  averageRating: number;
  ratingCount: number;
  activeOffers: number;
}

/**
 * Optional Enhancement: Real mentor leaderboard derived strictly from completed sessions & offer ratings
 */
export function getMentorLeaderboard(state: SkillSwapState): MentorLeaderboardRow[] {
  return state.members
    .map((mentor) => {
      const mentorOffers = state.offers.filter((o) => o.mentorId === mentor.id);
      const completedBookings = state.bookings.filter(
        (b) => b.mentorId === mentor.id && b.status === BookingStatus.Completed,
      );
      const creditsEarned = state.ledger
        .filter((e) => e.memberId === mentor.id && e.type === LedgerEntryType.Earning)
        .reduce((sum, e) => sum + e.amount, 0);

      const allRatings = mentorOffers.flatMap((o) => o.ratings);
      const averageRating =
        allRatings.length > 0
          ? Number(
              (allRatings.reduce((sum, r) => sum + r.score, 0) / allRatings.length).toFixed(1),
            )
          : 0;

      return {
        mentor,
        completedSessions: completedBookings.length,
        creditsEarned,
        averageRating,
        ratingCount: allRatings.length,
        activeOffers: mentorOffers.length,
      };
    })
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }
      return b.creditsEarned - a.creditsEarned;
    });
}

/**
 * Optional Enhancement: Export member ledger as RFC-4180 CSV
 */
export function generateLedgerCsv(member: Member, ledger: LedgerEntry[]): string {
  const memberEntries = ledger
    .filter((e) => e.memberId === member.id)
    .sort((a, b) => new Date(a.timestampISO).getTime() - new Date(b.timestampISO).getTime());

  let running = member.startingCredits;
  const rows: string[][] = [
    ['Date', 'Type', 'Booking ID', 'Skill Offer', 'Note', 'Amount (Credits)', 'Running Balance'],
    ['Initial', 'Starting Grant', '-', '-', 'New member welcome credits', `+${member.startingCredits}`, String(running)],
  ];

  for (const entry of memberEntries) {
    running += entry.amount;
    const amountStr = entry.amount >= 0 ? `+${entry.amount}` : String(entry.amount);
    rows.push([
      new Date(entry.timestampISO).toISOString(),
      entry.type,
      entry.bookingId,
      entry.offerTitle,
      entry.note,
      amountStr,
      String(running),
    ]);
  }

  return rows
    .map((cols) =>
      cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','),
    )
    .join('\n');
}
