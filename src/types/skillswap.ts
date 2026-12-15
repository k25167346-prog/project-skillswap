export enum SkillCategory {
  Programming = 'Programming',
  Languages = 'Languages',
  Music = 'Music',
  Design = 'Design',
  Academics = 'Academics',
  Career = 'Career',
}

export enum SkillLevel {
  Beginner = 'Beginner',
  Intermediate = 'Intermediate',
  Advanced = 'Advanced',
}

export enum BookingStatus {
  Booked = 'Booked',
  Completed = 'Completed',
  Cancelled = 'Cancelled',
}

export enum LedgerEntryType {
  Booking = 'Booking',
  Refund = 'Refund',
  Earning = 'Earning',
}

export type AppView = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export type MarketplaceSort = 'rating-desc' | 'cost-asc' | 'cost-desc' | 'slots-desc';

export interface Member {
  id: string;
  name: string;
  department: string;
  year: string;
  initials: string;
  accentHue: 'blue' | 'emerald' | 'amber' | 'violet' | 'rose';
  startingCredits: number;
}

export interface TimeSlot {
  id: string;
  startTimeISO: string;
  bookedByBookingId: string | null;
}

export interface Rating {
  id: string;
  bookingId: string;
  learnerId: string;
  learnerName: string;
  score: number; // 1..5
  comment: string;
  createdAtISO: string;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number; // 1..5
  slots: TimeSlot[];
  ratings: Rating[];
  createdAtISO: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  offerTitle: string;
  startTimeISO: string;
  durationMinutes: 30 | 60;
  creditCost: number;
  status: BookingStatus;
  createdAtISO: string;
  completedAtISO?: string;
  cancelledAtISO?: string;
  refundAmount?: number;
  rating?: number;
  reviewComment?: string;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // Negative for Booking, Positive for Refund / Earning
  bookingId: string;
  offerTitle: string;
  note: string;
  timestampISO: string;
}

export interface SkillSwapState {
  version: number;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  activeMemberId: string;
  rollNumber: string;
  nextBookingSeq: number;
  timeOffsetMinutes?: number;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  state: SkillSwapState;
  bookingId?: string;
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  slotStartTimesISO: string[];
}
