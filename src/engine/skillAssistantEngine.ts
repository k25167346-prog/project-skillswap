import { STORAGE_KEY } from '../data/seedData';
import {
  AppView,
  BookingStatus,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from '../types/skillswap';
import {
  calculateRefundPreview,
  formatSlotDateTime,
  getActiveLearnerBookings,
  getMemberBalance,
  getMemberById,
  getOfferAverageRating,
  getOpenFutureSlots,
  getRecommendedOffers,
  isOfferFullyBooked,
  MAX_ACTIVE_BOOKINGS,
} from './skillSwapEngine';

export interface AssistantOfferSuggestion {
  offerId: string;
  title: string;
  mentorName: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  openSlotCount: number;
  nextSlotLabel: string | null;
  ratingText: string;
  fullyBooked: boolean;
  isOwnOffer: boolean;
}

export interface AssistantResponse {
  text: string;
  highlights?: string[];
  offers?: AssistantOfferSuggestion[];
  suggestedView?: { label: string; view: AppView };
}

/**
 * Reads the live persisted SkillSwap state directly from browser localStorage
 * so the offline assistant always reflects real saved data.
 */
export function readLiveLocalStorageState(fallbackState: SkillSwapState): SkillSwapState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallbackState;
    const parsed = JSON.parse(raw) as SkillSwapState;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger)
    ) {
      return fallbackState;
    }
    return parsed;
  } catch {
    return fallbackState;
  }
}

function toSuggestion(
  offer: SkillOffer,
  state: SkillSwapState,
  activeMemberId: string,
  nowMs: number,
): AssistantOfferSuggestion {
  const mentor = getMemberById(state, offer.mentorId);
  const openSlots = getOpenFutureSlots(offer, nowMs);
  const { average, count } = getOfferAverageRating(offer);
  return {
    offerId: offer.id,
    title: offer.title,
    mentorName: mentor?.name ?? 'Unknown Mentor',
    category: offer.category,
    level: offer.level,
    durationMinutes: offer.durationMinutes,
    creditCost: offer.creditCost,
    openSlotCount: openSlots.length,
    nextSlotLabel: openSlots[0] ? formatSlotDateTime(openSlots[0].startTimeISO) : null,
    ratingText: count > 0 ? `${average.toFixed(1)} (${count})` : 'Unrated',
    fullyBooked: openSlots.length === 0,
    isOwnOffer: offer.mentorId === activeMemberId,
  };
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'any',
  'are',
  'available',
  'book',
  'can',
  'credits',
  'credit',
  'cr',
  'do',
  'find',
  'for',
  'have',
  'help',
  'how',
  'i',
  'in',
  'is',
  'me',
  'mentor',
  'mentors',
  'my',
  'offer',
  'offers',
  'on',
  'open',
  'please',
  'search',
  'session',
  'sessions',
  'show',
  'skill',
  'skills',
  'slot',
  'slots',
  'teach',
  'teaches',
  'teaching',
  'the',
  'time',
  'to',
  'what',
  'which',
  'who',
  'with',
]);

export function answerSkillAssistantQuery(
  rawQuery: string,
  fallbackState: SkillSwapState,
  nowMs: number,
): AssistantResponse {
  const state = readLiveLocalStorageState(fallbackState);
  const member = getMemberById(state, state.activeMemberId) ?? state.members[0];
  const balance = getMemberBalance(member, state.ledger);
  const activeBookings = getActiveLearnerBookings(state, member.id);
  const query = rawQuery.trim();
  const q = query.toLowerCase();

  if (!q) {
    return {
      text: `Hi ${member.name}! Ask me to recommend skills, filter offers by credit cost, check your wallet & booking limits, or search mentors, categories, and open slots.`,
    };
  }

  // 1. Cancellation & 2-hour refund rules
  if (
    /\b(cancel|cancellation|refund|2[\s-]?hour|two[\s-]?hour|policy|rule|rules)\b/.test(q) &&
    !/\bbook\b.*\bunder\b/.test(q)
  ) {
    const activeLines = activeBookings.map((b) => {
      const preview = calculateRefundPreview(b, nowMs);
      const timing =
        preview.hoursRemaining >= 0
          ? `${preview.hoursRemaining.toFixed(1)}h away`
          : 'past start time';
      return `${b.id} ("${b.offerTitle}", ${b.creditCost} cr, ${timing}): ${
        preview.isFullRefund ? 'Full refund' : '50% floor refund'
      } (${preview.refundAmount} cr)`;
    });

    return {
      text:
        'Cancellation follows the 2-hour rule: cancelling at least 2 hours before start time gives a 100% refund, while cancelling under 2 hours gives 50% rounded down (Math.floor(cost * 0.5)). Your booked time slot reopens immediately, and Completed or already Cancelled sessions cannot be cancelled.',
      highlights:
        activeLines.length > 0
          ? activeLines
          : [`${member.name} has no active Booked sessions to cancel right now.`],
      suggestedView: { label: 'Open My Sessions', view: 'sessions' },
    };
  }

  // 2. Wallet, credits, balance & booking limits
  if (
    /\b(wallet|balance|limit|limits|ledger|how many credits|my credits|active bookings|capacity|eligibility)\b/.test(
      q,
    )
  ) {
    const remainingSlots = Math.max(0, MAX_ACTIVE_BOOKINGS - activeBookings.length);
    const mentorBooked = state.bookings.filter(
      (b) => b.mentorId === member.id && b.status === BookingStatus.Booked,
    );
    const readyToComplete = mentorBooked.filter(
      (b) => nowMs >= new Date(b.startTimeISO).getTime(),
    );

    const highlights: string[] = [
      `Balance: ${balance} credits (started with ${member.startingCredits} cr, ${
        state.ledger.filter((l) => l.memberId === member.id).length
      } ledger entries)`,
      `Active learner bookings: ${activeBookings.length}/${MAX_ACTIVE_BOOKINGS} (${
        remainingSlots > 0 ? `${remainingSlots} booking slot${remainingSlots === 1 ? '' : 's'} remaining` : 'limit reached — cancel one before booking more'
      })`,
    ];

    if (mentorBooked.length > 0) {
      highlights.push(
        `Mentor Desk: ${mentorBooked.length} upcoming/ongoing session${
          mentorBooked.length === 1 ? '' : 's'
        } (${readyToComplete.length} past start time and ready to mark Completed)`,
      );
    }

    const affordableCount = state.offers.filter(
      (o) => o.mentorId !== member.id && !isOfferFullyBooked(o, nowMs) && o.creditCost <= balance,
    ).length;

    return {
      text: `Here is ${member.name}'s live wallet and rule status from your saved data (${affordableCount} open peer offers currently fit your ${balance}-credit budget):`,
      highlights,
      suggestedView: { label: 'Open Credit Wallet', view: 'wallet' },
    };
  }

  // 3. Personalized recommendations
  if (/\b(recommend|recommendation|suggest|for me|what should i learn|best skills|pick)\b/.test(q)) {
    const recs = getRecommendedOffers(state, member.id, nowMs);
    const fallbackOpen = state.offers
      .filter((o) => o.mentorId !== member.id && !isOfferFullyBooked(o, nowMs))
      .slice()
      .sort((a, b) => getOfferAverageRating(b).average - getOfferAverageRating(a).average);

    const chosen = recs.length > 0 ? recs.map((r) => r.offer) : fallbackOpen.slice(0, 3);
    const affordable = chosen.filter((o) => o.creditCost <= balance);
    const displayList = (affordable.length > 0 ? affordable : chosen).slice(0, 4);

    const limitNote =
      activeBookings.length >= MAX_ACTIVE_BOOKINGS
        ? ` Note: you are currently at the ${MAX_ACTIVE_BOOKINGS}/${MAX_ACTIVE_BOOKINGS} active booking limit, so cancel one session in My Sessions before booking a new slot.`
        : '';

    return {
      text: `Top skill picks for ${member.name} (excluding your own offers and Fully Booked listings):${limitNote}`,
      highlights: recs.slice(0, 3).map((r) => `${r.offer.title}: ${r.reason}`),
      offers: displayList.map((o) => toSuggestion(o, state, member.id, nowMs)),
      suggestedView: { label: 'Browse Marketplace', view: 'marketplace' },
    };
  }

  // 4. Credit cost threshold queries (e.g., "offers under 3 credits", "2 credits or less", "cheap")
  const underMatch = q.match(/(?:under|below|less than|<=|max|within)\s*(\d+)\s*(?:credits?|cr)?/);
  const exactCostMatch = q.match(/\b(\d+)\s*(?:credits?|cr)\b/);
  if (underMatch || /\b(cheap|cheapest|affordable|low cost|budget)\b/.test(q)) {
    const threshold = underMatch ? Number(underMatch[1]) : 3;
    const strictLess = /\b(under|below|less than)\b/.test(q) && !/<=|or less|within|max/.test(q);
    const matching = state.offers
      .filter((o) => (strictLess ? o.creditCost < threshold : o.creditCost <= threshold))
      .slice()
      .sort((a, b) => {
        const aOpen = isOfferFullyBooked(a, nowMs) ? 1 : 0;
        const bOpen = isOfferFullyBooked(b, nowMs) ? 1 : 0;
        if (aOpen !== bOpen) return aOpen - bOpen;
        if (a.creditCost !== b.creditCost) return a.creditCost - b.creditCost;
        return getOfferAverageRating(b).average - getOfferAverageRating(a).average;
      });

    return {
      text:
        matching.length > 0
          ? `Found ${matching.length} skill offer${matching.length === 1 ? '' : 's'} ${
              strictLess ? `under ${threshold}` : `up to ${threshold}`
            } credits:`
          : `No skill offers cost ${strictLess ? `under ${threshold}` : `${threshold} or fewer`} credits right now.`,
      offers: matching.slice(0, 5).map((o) => toSuggestion(o, state, member.id, nowMs)),
    };
  }

  // 5. My sessions / Mentor desk summary
  if (
    /\b(my sessions?|my bookings?|my schedule|mentor desk|my teaching|pending completion|mark completed|who booked my)\b/.test(
      q,
    )
  ) {
    const mentorPending = state.bookings.filter(
      (b) => b.mentorId === member.id && b.status === BookingStatus.Booked,
    );
    const highlights = [
      ...activeBookings.map(
        (b) =>
          `Learning ${b.id}: "${b.offerTitle}" (${formatSlotDateTime(b.startTimeISO)})`,
      ),
      ...mentorPending.map((b) => {
        const started = nowMs >= new Date(b.startTimeISO).getTime();
        return `Teaching ${b.id}: "${b.offerTitle}" — ${
          started ? 'started, ready to mark Completed (+' + b.creditCost + ' cr)' : 'awaiting start time'
        }`;
      }),
    ];

    return {
      text: `${member.name} has ${activeBookings.length} active learner booking${
        activeBookings.length === 1 ? '' : 's'
      } and ${mentorPending.length} booked teaching session${
        mentorPending.length === 1 ? '' : 's'
      }.`,
      highlights:
        highlights.length > 0
          ? highlights
          : ['No active learner or mentor sessions currently scheduled.'],
      suggestedView:
        mentorPending.length > 0
          ? { label: 'Open Mentor Desk', view: 'mentor' }
          : { label: 'Open My Sessions', view: 'sessions' },
    };
  }

  // 6. Fully booked check
  if (/\b(fully booked|full|sold out|no slots)\b/.test(q)) {
    const fullOffers = state.offers.filter((o) => isOfferFullyBooked(o, nowMs));
    return {
      text:
        fullOffers.length > 0
          ? `There ${fullOffers.length === 1 ? 'is' : 'are'} ${fullOffers.length} Fully Booked offer${
              fullOffers.length === 1 ? '' : 's'
            } with 0 open future slots:`
          : 'Every skill offer currently has at least one open future slot.',
      offers: fullOffers.map((o) => toSuggestion(o, state, member.id, nowMs)),
    };
  }

  // 7. General natural-language search across categories, levels, mentors, duration, title, description, open slots
  const matchedCategories = Object.values(SkillCategory).filter((cat) =>
    q.includes(cat.toLowerCase()),
  );
  const matchedLevels = Object.values(SkillLevel).filter((lvl) => q.includes(lvl.toLowerCase()));
  const matchedMentors = state.members.filter((m) => {
    const parts = m.name.toLowerCase().split(/\s+/);
    return parts.some((p) => p.length >= 3 && q.includes(p)) || q.includes(m.name.toLowerCase());
  });
  const durationFilter = /\b30\s*(min|mins|minutes)\b/.test(q)
    ? 30
    : /\b60\s*(min|mins|minutes)\b/.test(q)
      ? 60
      : null;

  const keywords = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

  const scoredOffers = state.offers
    .map((offer) => {
      const mentor = getMemberById(state, offer.mentorId);
      const openSlots = getOpenFutureSlots(offer, nowMs);
      let score = 0;

      if (matchedCategories.length > 0) {
        if (!matchedCategories.includes(offer.category)) return null;
        score += 4;
      }
      if (matchedLevels.length > 0) {
        if (!matchedLevels.includes(offer.level)) return null;
        score += 3;
      }
      if (matchedMentors.length > 0) {
        if (!matchedMentors.some((m) => m.id === offer.mentorId)) return null;
        score += 5;
      }
      if (durationFilter !== null) {
        if (offer.durationMinutes !== durationFilter) return null;
        score += 2;
      }
      if (exactCostMatch && offer.creditCost === Number(exactCostMatch[1])) {
        score += 3;
      }

      const haystack = `${offer.title} ${offer.description} ${offer.category} ${offer.level} ${
        mentor?.name ?? ''
      }`.toLowerCase();

      for (const kw of keywords) {
        if (haystack.includes(kw)) {
          score += offer.title.toLowerCase().includes(kw) ? 4 : 2;
        }
      }

      // If user explicitly asks about open/available slots with no other narrow filter
      if (
        score === 0 &&
        /\b(open|available|slot|slots|all offers|list|marketplace)\b/.test(q) &&
        openSlots.length > 0
      ) {
        score = openSlots.length;
      }

      if (score <= 0) return null;
      return {
        offer,
        score: score + (openSlots.length > 0 ? 1 : 0),
        openCount: openSlots.length,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return getOfferAverageRating(b.offer).average - getOfferAverageRating(a.offer).average;
    });

  if (scoredOffers.length > 0) {
    const topMatches = scoredOffers.slice(0, 5).map((item) => item.offer);
    const totalOpenSlots = scoredOffers.reduce((sum, item) => sum + item.openCount, 0);
    return {
      text: `Found ${scoredOffers.length} matching offer${
        scoredOffers.length === 1 ? '' : 's'
      } (${totalOpenSlots} open future slot${totalOpenSlots === 1 ? '' : 's'} total) for "${query}":`,
      offers: topMatches.map((o) => toSuggestion(o, state, member.id, nowMs)),
    };
  }

  return {
    text: `I couldn't find an offer matching "${query}" across the ${state.offers.length} saved SkillSwap listings. Try searching a mentor (Aarav, Maya, Rohan, Elena, Zaid), a category (Programming, Design, Languages, Music, Academics, Career), or click a quick prompt below.`,
    highlights: [
      `Active member: ${member.name} (${balance} cr · ${activeBookings.length}/${MAX_ACTIVE_BOOKINGS} booked)`,
    ],
  };
}
