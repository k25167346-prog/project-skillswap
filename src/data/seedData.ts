import {
  Booking,
  BookingStatus,
  LedgerEntry,
  LedgerEntryType,
  Member,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from '../types/skillswap';
import { STARTING_CREDITS } from '../engine/skillSwapEngine';

export const STORAGE_KEY = 'skillswap_platform_state_v1';

function offsetTime(baseMs: number, hoursOffset: number, minutesOffset: number = 0): string {
  return new Date(baseMs + hoursOffset * 3600_000 + minutesOffset * 60_000).toISOString();
}

function futureDayAtHour(baseMs: number, daysAhead: number, hour24: number, minute: number = 0): string {
  const d = new Date(baseMs + daysAhead * 24 * 3600_000);
  d.setHours(hour24, minute, 0, 0);
  return d.toISOString();
}

export function createInitialSeedState(nowMs: number = Date.now()): SkillSwapState {
  const members: Member[] = [
    {
      id: 'mem-aarav',
      name: 'Aarav Mehta',
      department: 'Computer Science',
      year: '3rd Year',
      initials: 'AM',
      accentHue: 'blue',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-maya',
      name: 'Maya Lin',
      department: 'Interaction Design',
      year: '2nd Year',
      initials: 'ML',
      accentHue: 'emerald',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-rohan',
      name: 'Rohan Kapoor',
      department: 'Electrical Engineering',
      year: '4th Year',
      initials: 'RK',
      accentHue: 'amber',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-elena',
      name: 'Elena Vance',
      department: 'Modern Languages & Music',
      year: '3rd Year',
      initials: 'EV',
      accentHue: 'violet',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-zaid',
      name: 'Zaid Siddiqui',
      department: 'Data Science',
      year: '3rd Year',
      initials: 'ZS',
      accentHue: 'rose',
      startingCredits: STARTING_CREDITS,
    },
  ];

  // Shared slot timestamps for easy time-overlap testing
  const tomorrow10AM = futureDayAtHour(nowMs, 1, 10, 0);
  const day2_14PM = futureDayAtHour(nowMs, 2, 14, 0);
  const day3_16PM = futureDayAtHour(nowMs, 3, 16, 0);

  // Special timing slots for self-test scenarios
  const pastUnbookedSlot = offsetTime(nowMs, -3, 0); // 3 hours ago (past unbooked slot to test block)
  const pastStartedSlot = offsetTime(nowMs, 0, -45); // Started 45 mins ago (booked by Rohan on Zaid's offer -> ready to mark Completed)
  const underTwoHoursSlot = offsetTime(nowMs, 0, 55); // Starts in 55 mins (booked by Rohan on Elena's offer -> <2h 50% refund test)
  const overFiveHoursSlot = offsetTime(nowMs, 5, 0); // Starts in 5 hours (booked by Rohan on Aarav's offer -> >=2h 100% refund test)
  const quickLessThan2hOpenSlot = offsetTime(nowMs, 1, 15); // Open slot in 1h 15m (for Aarav to also test <2h cancellation if desired)

  const offers: SkillOffer[] = [
    {
      id: 'offer-ts-react',
      title: 'TypeScript & React State Patterns',
      description: 'Hands-on walkthrough of custom hooks, strict TypeScript narrowing, and clean component architecture.',
      mentorId: 'mem-aarav',
      category: SkillCategory.Programming,
      level: SkillLevel.Intermediate,
      durationMinutes: 60,
      creditCost: 3,
      createdAtISO: offsetTime(nowMs, -72),
      slots: [
        { id: 'slot-ts-1', startTimeISO: overFiveHoursSlot, bookedByBookingId: 'BK-0004' },
        { id: 'slot-ts-2', startTimeISO: tomorrow10AM, bookedByBookingId: null },
        { id: 'slot-ts-3', startTimeISO: day2_14PM, bookedByBookingId: null },
        { id: 'slot-ts-4', startTimeISO: futureDayAtHour(nowMs, 4, 15, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-ts-1',
          bookingId: 'BK-SEED-1',
          learnerId: 'mem-zaid',
          learnerName: 'Zaid Siddiqui',
          score: 5,
          comment: 'Clear explanation of discriminated unions and reducer patterns.',
          createdAtISO: offsetTime(nowMs, -48),
        },
        {
          id: 'rat-ts-2',
          bookingId: 'BK-SEED-2',
          learnerId: 'mem-maya',
          learnerName: 'Maya Lin',
          score: 5,
          comment: 'Helped me refactor my portfolio project in one session.',
          createdAtISO: offsetTime(nowMs, -30),
        },
      ],
    },
    {
      id: 'offer-git-workflows',
      title: 'Git Branching, Rebasing & PR Hygiene',
      description: 'Learn conflict resolution, interactive rebase, and team pull-request workflows without losing commits.',
      mentorId: 'mem-aarav',
      category: SkillCategory.Programming,
      level: SkillLevel.Beginner,
      durationMinutes: 30,
      creditCost: 1,
      createdAtISO: offsetTime(nowMs, -60),
      slots: [
        { id: 'slot-git-1', startTimeISO: pastUnbookedSlot, bookedByBookingId: null },
        { id: 'slot-git-2', startTimeISO: quickLessThan2hOpenSlot, bookedByBookingId: null },
        { id: 'slot-git-3', startTimeISO: futureDayAtHour(nowMs, 1, 16, 30), bookedByBookingId: null },
        { id: 'slot-git-4', startTimeISO: futureDayAtHour(nowMs, 3, 11, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-git-1',
          bookingId: 'BK-SEED-3',
          learnerId: 'mem-elena',
          learnerName: 'Elena Vance',
          score: 4,
          comment: 'Quick, practical 30-minute walkthrough.',
          createdAtISO: offsetTime(nowMs, -20),
        },
      ],
    },
    {
      id: 'offer-dp-algos',
      title: 'Dynamic Programming & Graph Interviews',
      description: 'Break down memoization, tabulation, and shortest-path algorithms with whiteboard practice.',
      mentorId: 'mem-aarav',
      category: SkillCategory.Academics,
      level: SkillLevel.Advanced,
      durationMinutes: 60,
      creditCost: 4,
      createdAtISO: offsetTime(nowMs, -80),
      slots: [
        { id: 'slot-dp-1', startTimeISO: futureDayAtHour(nowMs, 2, 11, 0), bookedByBookingId: null },
        { id: 'slot-dp-2', startTimeISO: futureDayAtHour(nowMs, 5, 17, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-dp-1',
          bookingId: 'BK-SEED-4',
          learnerId: 'mem-rohan',
          learnerName: 'Rohan Kapoor',
          score: 5,
          comment: 'Finally understood state transitions in DP problems.',
          createdAtISO: offsetTime(nowMs, -36),
        },
      ],
    },
    {
      id: 'offer-figma-systems',
      title: 'Figma Auto-Layout & Design Tokens',
      description: 'Build responsive component libraries, variable tokens, and clean developer handoff specs in Figma.',
      mentorId: 'mem-maya',
      category: SkillCategory.Design,
      level: SkillLevel.Intermediate,
      durationMinutes: 60,
      creditCost: 4,
      createdAtISO: offsetTime(nowMs, -55),
      slots: [
        { id: 'slot-fig-1', startTimeISO: tomorrow10AM, bookedByBookingId: null },
        { id: 'slot-fig-2', startTimeISO: day3_16PM, bookedByBookingId: null },
        { id: 'slot-fig-3', startTimeISO: futureDayAtHour(nowMs, 4, 14, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-fig-1',
          bookingId: 'BK-SEED-5',
          learnerId: 'mem-aarav',
          learnerName: 'Aarav Mehta',
          score: 5,
          comment: 'My UI spacing and auto-layout grids look 10x cleaner now.',
          createdAtISO: offsetTime(nowMs, -24),
        },
      ],
    },
    {
      id: 'offer-ui-typo',
      title: 'Editorial Typography & Grid Discipline',
      description: 'Pair display and body fonts, set readable line measures, and structure balanced page layouts.',
      mentorId: 'mem-maya',
      category: SkillCategory.Design,
      level: SkillLevel.Beginner,
      durationMinutes: 30,
      creditCost: 2,
      createdAtISO: offsetTime(nowMs, -40),
      slots: [
        { id: 'slot-typ-1', startTimeISO: futureDayAtHour(nowMs, 1, 14, 0), bookedByBookingId: null },
        { id: 'slot-typ-2', startTimeISO: futureDayAtHour(nowMs, 3, 10, 0), bookedByBookingId: null },
        { id: 'slot-typ-3', startTimeISO: futureDayAtHour(nowMs, 5, 15, 30), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-typ-1',
          bookingId: 'BK-SEED-6',
          learnerId: 'mem-elena',
          learnerName: 'Elena Vance',
          score: 4,
          comment: 'Great breakdown of typographic scale and contrast.',
          createdAtISO: offsetTime(nowMs, -16),
        },
      ],
    },
    {
      id: 'offer-mandarin',
      title: 'Mandarin Tones & Everyday Conversation',
      description: 'Master the four tones, pinyin pronunciation, and practical campus greetings in a relaxed 1-on-1.',
      mentorId: 'mem-maya',
      category: SkillCategory.Languages,
      level: SkillLevel.Beginner,
      durationMinutes: 30,
      creditCost: 2,
      createdAtISO: offsetTime(nowMs, -90),
      slots: [
        { id: 'slot-man-1', startTimeISO: offsetTime(nowMs, -24), bookedByBookingId: 'BK-0001' },
        { id: 'slot-man-2', startTimeISO: futureDayAtHour(nowMs, 2, 10, 0), bookedByBookingId: null },
        { id: 'slot-man-3', startTimeISO: futureDayAtHour(nowMs, 6, 11, 30), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-man-1',
          bookingId: 'BK-SEED-7',
          learnerId: 'mem-zaid',
          learnerName: 'Zaid Siddiqui',
          score: 5,
          comment: 'Patient feedback on third-tone sandhi rules.',
          createdAtISO: offsetTime(nowMs, -22),
        },
      ],
    },
    {
      id: 'offer-embedded-c',
      title: 'Embedded C, PWM & Arduino Prototyping',
      description: 'Debug microcontroller timers, interrupts, I2C sensors, and real-time hardware loops.',
      mentorId: 'mem-rohan',
      category: SkillCategory.Programming,
      level: SkillLevel.Intermediate,
      durationMinutes: 60,
      creditCost: 5,
      createdAtISO: offsetTime(nowMs, -100),
      slots: [
        { id: 'slot-emb-1', startTimeISO: tomorrow10AM, bookedByBookingId: null },
        { id: 'slot-emb-2', startTimeISO: futureDayAtHour(nowMs, 3, 18, 0), bookedByBookingId: null },
        { id: 'slot-emb-3', startTimeISO: futureDayAtHour(nowMs, 5, 16, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-emb-1',
          bookingId: 'BK-SEED-8',
          learnerId: 'mem-aarav',
          learnerName: 'Aarav Mehta',
          score: 4,
          comment: 'Fixed my I2C timing issue and explained logic analyzers.',
          createdAtISO: offsetTime(nowMs, -42),
        },
      ],
    },
    {
      id: 'offer-linear-alg',
      title: 'Linear Algebra: Eigenvalues & SVD Prep',
      description: 'Intuitive geometric derivations and exam problem drills for matrices, orthogonality, and SVD.',
      mentorId: 'mem-rohan',
      category: SkillCategory.Academics,
      level: SkillLevel.Intermediate,
      durationMinutes: 60,
      creditCost: 3,
      createdAtISO: offsetTime(nowMs, -65),
      slots: [
        { id: 'slot-lin-1', startTimeISO: day2_14PM, bookedByBookingId: 'BK-0005' },
        { id: 'slot-lin-2', startTimeISO: futureDayAtHour(nowMs, 4, 11, 0), bookedByBookingId: null },
        { id: 'slot-lin-3', startTimeISO: futureDayAtHour(nowMs, 6, 15, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-lin-1',
          bookingId: 'BK-SEED-9',
          learnerId: 'mem-maya',
          learnerName: 'Maya Lin',
          score: 5,
          comment: 'Visualized eigenvalues clearly before my midterm.',
          createdAtISO: offsetTime(nowMs, -18),
        },
      ],
    },
    {
      id: 'offer-resume-prep',
      title: 'Technical Resume Review & Mock Screening',
      description: 'Line-by-line bullet rewriting using measurable impact metrics plus a 15-minute behavioral drill.',
      mentorId: 'mem-rohan',
      category: SkillCategory.Career,
      level: SkillLevel.Beginner,
      durationMinutes: 30,
      creditCost: 2,
      createdAtISO: offsetTime(nowMs, -50),
      // Fully Booked offer #1: every slot is already booked!
      slots: [
        { id: 'slot-res-1', startTimeISO: futureDayAtHour(nowMs, 1, 17, 0), bookedByBookingId: 'BK-FULL-1' },
        { id: 'slot-res-2', startTimeISO: futureDayAtHour(nowMs, 2, 17, 0), bookedByBookingId: 'BK-FULL-2' },
      ],
      ratings: [
        {
          id: 'rat-res-1',
          bookingId: 'BK-SEED-10',
          learnerId: 'mem-elena',
          learnerName: 'Elena Vance',
          score: 5,
          comment: 'Super actionable resume feedback.',
          createdAtISO: offsetTime(nowMs, -12),
        },
      ],
    },
    {
      id: 'offer-spanish-conv',
      title: 'Spanish Conversation & Listening Fluency',
      description: 'Real-world spoken Spanish practice with gentle grammar corrections and idiomatic expressions.',
      mentorId: 'mem-elena',
      category: SkillCategory.Languages,
      level: SkillLevel.Beginner,
      durationMinutes: 60,
      creditCost: 3,
      createdAtISO: offsetTime(nowMs, -70),
      slots: [
        { id: 'slot-spa-1', startTimeISO: underTwoHoursSlot, bookedByBookingId: 'BK-0003' },
        { id: 'slot-spa-2', startTimeISO: tomorrow10AM, bookedByBookingId: null },
        { id: 'slot-spa-3', startTimeISO: futureDayAtHour(nowMs, 3, 14, 0), bookedByBookingId: null },
        { id: 'slot-spa-4', startTimeISO: futureDayAtHour(nowMs, 5, 11, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-spa-1',
          bookingId: 'BK-SEED-11',
          learnerId: 'mem-maya',
          learnerName: 'Maya Lin',
          score: 5,
          comment: 'Zero pressure environment, really built my confidence speaking.',
          createdAtISO: offsetTime(nowMs, -28),
        },
      ],
    },
    {
      id: 'offer-acoustic-guitar',
      title: 'Acoustic Fingerstyle Guitar Fundamentals',
      description: 'Thumb-independence exercises, clean chord transitions, and Travis picking patterns for beginners.',
      mentorId: 'mem-elena',
      category: SkillCategory.Music,
      level: SkillLevel.Intermediate,
      durationMinutes: 60,
      creditCost: 3,
      createdAtISO: offsetTime(nowMs, -84),
      slots: [
        { id: 'slot-gtr-1', startTimeISO: day3_16PM, bookedByBookingId: 'BK-0006' },
        { id: 'slot-gtr-2', startTimeISO: futureDayAtHour(nowMs, 2, 18, 30), bookedByBookingId: null },
        { id: 'slot-gtr-3', startTimeISO: futureDayAtHour(nowMs, 4, 17, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-gtr-1',
          bookingId: 'BK-SEED-12',
          learnerId: 'mem-zaid',
          learnerName: 'Zaid Siddiqui',
          score: 4,
          comment: 'Great fingerpicking drills to practice at home.',
          createdAtISO: offsetTime(nowMs, -15),
        },
      ],
    },
    {
      id: 'offer-music-theory',
      title: 'Circle of Fifths & Ear Training',
      description: 'Identify intervals, chord progressions, and key signatures quickly by ear.',
      mentorId: 'mem-elena',
      category: SkillCategory.Music,
      level: SkillLevel.Beginner,
      durationMinutes: 30,
      creditCost: 2,
      createdAtISO: offsetTime(nowMs, -62),
      // Fully Booked offer #2: all slots taken
      slots: [
        { id: 'slot-mus-1', startTimeISO: futureDayAtHour(nowMs, 1, 19, 0), bookedByBookingId: 'BK-FULL-3' },
        { id: 'slot-mus-2', startTimeISO: futureDayAtHour(nowMs, 4, 19, 0), bookedByBookingId: 'BK-FULL-4' },
      ],
      ratings: [
        {
          id: 'rat-mus-1',
          bookingId: 'BK-SEED-13',
          learnerId: 'mem-rohan',
          learnerName: 'Rohan Kapoor',
          score: 5,
          comment: 'Finally able to hear minor vs major seventh voicings.',
          createdAtISO: offsetTime(nowMs, -10),
        },
      ],
    },
    {
      id: 'offer-pandas-data',
      title: 'Python Data Cleaning with Pandas',
      description: 'Vectorized joins, groupbys, missing-value imputation, and tidy exploratory notebooks.',
      mentorId: 'mem-zaid',
      category: SkillCategory.Programming,
      level: SkillLevel.Intermediate,
      durationMinutes: 60,
      creditCost: 2,
      createdAtISO: offsetTime(nowMs, -75),
      slots: [
        { id: 'slot-pan-1', startTimeISO: pastStartedSlot, bookedByBookingId: 'BK-0002' },
        { id: 'slot-pan-2', startTimeISO: futureDayAtHour(nowMs, 1, 13, 0), bookedByBookingId: null },
        { id: 'slot-pan-3', startTimeISO: futureDayAtHour(nowMs, 4, 16, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-pan-1',
          bookingId: 'BK-SEED-14',
          learnerId: 'mem-aarav',
          learnerName: 'Aarav Mehta',
          score: 5,
          comment: 'Cut my data-prep script runtime in half.',
          createdAtISO: offsetTime(nowMs, -34),
        },
      ],
    },
    {
      id: 'offer-sql-tuning',
      title: 'PostgreSQL Indexing & Query Tuning',
      description: 'Read EXPLAIN ANALYZE plans, choose composite indexes, and eliminate N+1 query bottlenecks.',
      mentorId: 'mem-zaid',
      category: SkillCategory.Programming,
      level: SkillLevel.Advanced,
      durationMinutes: 60,
      creditCost: 5,
      createdAtISO: offsetTime(nowMs, -95),
      slots: [
        { id: 'slot-sql-1', startTimeISO: futureDayAtHour(nowMs, 2, 11, 30), bookedByBookingId: null },
        { id: 'slot-sql-2', startTimeISO: futureDayAtHour(nowMs, 5, 14, 0), bookedByBookingId: null },
      ],
      ratings: [
        {
          id: 'rat-sql-1',
          bookingId: 'BK-SEED-15',
          learnerId: 'mem-rohan',
          learnerName: 'Rohan Kapoor',
          score: 5,
          comment: 'Deep technical session with real query plans.',
          createdAtISO: offsetTime(nowMs, -25),
        },
      ],
    },
  ];

  const bookings: Booking[] = [
    // BK-0001: Rohan's Completed session (UNRATED so evaluator can test rating it once & seeing second rating blocked!)
    {
      id: 'BK-0001',
      offerId: 'offer-mandarin',
      slotId: 'slot-man-1',
      learnerId: 'mem-rohan',
      mentorId: 'mem-maya',
      offerTitle: 'Mandarin Tones & Everyday Conversation',
      startTimeISO: offsetTime(nowMs, -24),
      durationMinutes: 30,
      creditCost: 2,
      status: BookingStatus.Completed,
      createdAtISO: offsetTime(nowMs, -48),
      completedAtISO: offsetTime(nowMs, -23),
    },
    // BK-0002: Rohan's Booked session that STARTED 45 minutes ago (Zaid can immediately test marking it Completed!)
    {
      id: 'BK-0002',
      offerId: 'offer-pandas-data',
      slotId: 'slot-pan-1',
      learnerId: 'mem-rohan',
      mentorId: 'mem-zaid',
      offerTitle: 'Python Data Cleaning with Pandas',
      startTimeISO: pastStartedSlot,
      durationMinutes: 60,
      creditCost: 2,
      status: BookingStatus.Booked,
      createdAtISO: offsetTime(nowMs, -12),
    },
    // BK-0003: Rohan's Booked session starting in 55 mins (< 2 hours -> 50% rounded down refund = 1 credit!)
    {
      id: 'BK-0003',
      offerId: 'offer-spanish-conv',
      slotId: 'slot-spa-1',
      learnerId: 'mem-rohan',
      mentorId: 'mem-elena',
      offerTitle: 'Spanish Conversation & Listening Fluency',
      startTimeISO: underTwoHoursSlot,
      durationMinutes: 60,
      creditCost: 3,
      status: BookingStatus.Booked,
      createdAtISO: offsetTime(nowMs, -6),
    },
    // BK-0004: Rohan's Booked session starting in 6 hours (>= 2 hours -> 100% full refund = 3 credits!)
    {
      id: 'BK-0004',
      offerId: 'offer-ts-react',
      slotId: 'slot-ts-1',
      learnerId: 'mem-rohan',
      mentorId: 'mem-aarav',
      offerTitle: 'TypeScript & React State Patterns',
      startTimeISO: overFiveHoursSlot,
      durationMinutes: 60,
      creditCost: 3,
      status: BookingStatus.Booked,
      createdAtISO: offsetTime(nowMs, -5),
    },
    // BK-0005 & BK-0006: Maya's 2 active bookings costing 3 + 3 = 6 credits -> Maya has 4 credits left!
    // Allows instant testing of "Book a 5-credit session with 4 credits -> Blocked"
    {
      id: 'BK-0005',
      offerId: 'offer-linear-alg',
      slotId: 'slot-lin-1',
      learnerId: 'mem-maya',
      mentorId: 'mem-rohan',
      offerTitle: 'Linear Algebra: Eigenvalues & SVD Prep',
      startTimeISO: day2_14PM,
      durationMinutes: 60,
      creditCost: 3,
      status: BookingStatus.Booked,
      createdAtISO: offsetTime(nowMs, -8),
    },
    {
      id: 'BK-0006',
      offerId: 'offer-acoustic-guitar',
      slotId: 'slot-gtr-1',
      learnerId: 'mem-maya',
      mentorId: 'mem-elena',
      offerTitle: 'Acoustic Fingerstyle Guitar Fundamentals',
      startTimeISO: day3_16PM,
      durationMinutes: 60,
      creditCost: 3,
      status: BookingStatus.Booked,
      createdAtISO: offsetTime(nowMs, -4),
    },
  ];

  // Reconciled Ledger Entries for all seeded bookings & completions
  // - Aarav: 10 starting + 0 ledger = 10 credits (clean slate!)
  // - Maya: 10 starting + 2 (earned BK-0001) - 3 (BK-0005) - 3 (BK-0006) = 6?
  //   WAIT: We want Maya to have EXACTLY 4 credits so she tests "4 credits vs 5-credit session"!
  //   Let's check: Maya earned +2 from BK-0001, so if Maya's bookings cost 3 + 3 + 2? No, if Maya's bookings cost 3 and 5? Or if BK-0001 was taught by Elena or Zaid?
  //   Aha! Let's check! If Maya did NOT teach BK-0001 (instead let's have Rohan's completed session be taught by Zaid or Elena, OR let's adjust!):
  //   If BK-0001 was Maya teaching Mandarin (2 cr), Maya gets +2 -> 12 - 6 = 6.
  //   Instead, let's keep Maya as having 0 earnings initially, and BK-0001 be Elena teaching Spanish/Music OR Zaid teaching? Wait: if Rohan took `BK-0001` from Elena (`offer-music-theory` or `offer-spanish-conv`, 2 cr) or if Maya spent 4 + 2 = 6 cr (no earnings):
  //   Maya: 10 starting - 3 (Linear Algebra) - 3 (Acoustic Guitar) = 4 credits!
  //   Rohan: 10 starting - 2 (Completed BK-0001) - 2 (Booked BK-0002) - 3 (Booked BK-0003) - 3 (Booked BK-0004) + 4 (Earning from teaching earlier) -> wait: if Rohan has an Earning entry, let's tie every Earning entry to an actual Completed booking in `bookings` so every ledger row has a real session!
  //   Let's do that! Let's make BK-0001 be Elena learning from Rohan? No, Rohan needs a Completed booking in *his* My Sessions so he can rate it!
  //   So:
  //   - BK-0001: Learner = Rohan, Mentor = Elena (`offer-music-theory`, 2 cr) -> Completed! (Rohan can rate it; Elena earns +2!)
  //   - BK-0007: Learner = Elena, Mentor = Rohan (`offer-resume-prep`, 2 cr) -> Completed! (Rohan earns +2, Elena pays -2!) -> wait: Elena: 10 + 2 - 2 = 10; Rohan: 10 - 2 + 2 - 2 - 3 - 3 = 2 credits!
  //   And Maya: 10 - 3 (BK-0005) - 3 (BK-0006) = 4 credits!
  //   Let's verify every member's balance with that:
  //   - Aarav: 10 (no initial ledger entries) -> 10 credits!
  //   - Maya: 10 - 3 - 3 = 4 credits! (2 active bookings, 4 credits — perfect for testing 5-credit block!)
  //   - Rohan: 10 - 2 (BK-0001) + 2 (BK-0007 earning) - 2 (BK-0002) - 3 (BK-0003) - 3 (BK-0004) = 2 credits! (3 active bookings + 1 unrated completed!)
  //   - Elena: 10 + 2 (BK-0001 earning) - 2 (BK-0007) = 10 credits!
  //   - Zaid: 10 (no initial ledger entries) -> 10 credits! (Has BK-0002 pending completion in Mentor Desk!)

  // Let's update BK-0001 to be Elena's `offer-music-theory` (Wait: offer-music-theory is Fully Booked, let's keep slot-mus-0 as completed or add a past completed slot on offer-music-theory!) and add BK-0007 for Elena learning `offer-resume-prep` from Rohan!
  offers[5].slots = [
    { id: 'slot-man-2', startTimeISO: futureDayAtHour(nowMs, 2, 10, 0), bookedByBookingId: null },
    { id: 'slot-man-3', startTimeISO: futureDayAtHour(nowMs, 6, 11, 30), bookedByBookingId: null },
  ];

  // Add past completed slot to offer-music-theory (index 11) and offer-resume-prep (index 8)
  offers[11].slots = [
    { id: 'slot-mus-0', startTimeISO: offsetTime(nowMs, -24), bookedByBookingId: 'BK-0001' },
    ...offers[11].slots,
  ];
  offers[8].slots = [
    { id: 'slot-res-0', startTimeISO: offsetTime(nowMs, -36), bookedByBookingId: 'BK-0007' },
    ...offers[8].slots,
  ];

  bookings[0] = {
    id: 'BK-0001',
    offerId: 'offer-music-theory',
    slotId: 'slot-mus-0',
    learnerId: 'mem-rohan',
    mentorId: 'mem-elena',
    offerTitle: 'Circle of Fifths & Ear Training',
    startTimeISO: offsetTime(nowMs, -24),
    durationMinutes: 30,
    creditCost: 2,
    status: BookingStatus.Completed,
    createdAtISO: offsetTime(nowMs, -48),
    completedAtISO: offsetTime(nowMs, -23),
  };

  bookings.push({
    id: 'BK-0007',
    offerId: 'offer-resume-prep',
    slotId: 'slot-res-0',
    learnerId: 'mem-elena',
    mentorId: 'mem-rohan',
    offerTitle: 'Technical Resume Review & Mock Screening',
    startTimeISO: offsetTime(nowMs, -36),
    durationMinutes: 30,
    creditCost: 2,
    status: BookingStatus.Completed,
    createdAtISO: offsetTime(nowMs, -60),
    completedAtISO: offsetTime(nowMs, -35),
    rating: 5,
    reviewComment: 'Super actionable resume feedback.',
  });

  const ledger: LedgerEntry[] = [
    {
      id: 'LED-0001',
      memberId: 'mem-rohan',
      type: LedgerEntryType.Booking,
      amount: -2,
      bookingId: 'BK-0001',
      offerTitle: 'Circle of Fifths & Ear Training',
      note: 'Booked 30-min session',
      timestampISO: offsetTime(nowMs, -48),
    },
    {
      id: 'LED-0002',
      memberId: 'mem-elena',
      type: LedgerEntryType.Earning,
      amount: 2,
      bookingId: 'BK-0001',
      offerTitle: 'Circle of Fifths & Ear Training',
      note: 'Earned for teaching session BK-0001',
      timestampISO: offsetTime(nowMs, -23),
    },
    {
      id: 'LED-0003',
      memberId: 'mem-elena',
      type: LedgerEntryType.Booking,
      amount: -2,
      bookingId: 'BK-0007',
      offerTitle: 'Technical Resume Review & Mock Screening',
      note: 'Booked 30-min session',
      timestampISO: offsetTime(nowMs, -60),
    },
    {
      id: 'LED-0004',
      memberId: 'mem-rohan',
      type: LedgerEntryType.Earning,
      amount: 2,
      bookingId: 'BK-0007',
      offerTitle: 'Technical Resume Review & Mock Screening',
      note: 'Earned for teaching session BK-0007',
      timestampISO: offsetTime(nowMs, -35),
    },
    {
      id: 'LED-0005',
      memberId: 'mem-rohan',
      type: LedgerEntryType.Booking,
      amount: -2,
      bookingId: 'BK-0002',
      offerTitle: 'Python Data Cleaning with Pandas',
      note: 'Booked 60-min session',
      timestampISO: offsetTime(nowMs, -12),
    },
    {
      id: 'LED-0006',
      memberId: 'mem-rohan',
      type: LedgerEntryType.Booking,
      amount: -3,
      bookingId: 'BK-0003',
      offerTitle: 'Spanish Conversation & Listening Fluency',
      note: 'Booked 60-min session',
      timestampISO: offsetTime(nowMs, -6),
    },
    {
      id: 'LED-0007',
      memberId: 'mem-rohan',
      type: LedgerEntryType.Booking,
      amount: -3,
      bookingId: 'BK-0004',
      offerTitle: 'TypeScript & React State Patterns',
      note: 'Booked 60-min session',
      timestampISO: offsetTime(nowMs, -5),
    },
    {
      id: 'LED-0008',
      memberId: 'mem-maya',
      type: LedgerEntryType.Booking,
      amount: -3,
      bookingId: 'BK-0005',
      offerTitle: 'Linear Algebra: Eigenvalues & SVD Prep',
      note: 'Booked 60-min session',
      timestampISO: offsetTime(nowMs, -8),
    },
    {
      id: 'LED-0009',
      memberId: 'mem-maya',
      type: LedgerEntryType.Booking,
      amount: -3,
      bookingId: 'BK-0006',
      offerTitle: 'Acoustic Fingerstyle Guitar Fundamentals',
      note: 'Booked 60-min session',
      timestampISO: offsetTime(nowMs, -4),
    },
  ];

  return {
    version: 1,
    members,
    offers,
    bookings,
    ledger,
    activeMemberId: 'mem-aarav',
    rollNumber: '2601030099',
    nextBookingSeq: 8,
    timeOffsetMinutes: 0,
  };
}

export function loadPersistedState(): SkillSwapState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as SkillSwapState;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger)
    ) {
      const seeded = createInitialSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    if (!parsed.rollNumber || parsed.rollNumber === '24CS10042') {
      parsed.rollNumber = '2601030099';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    if (typeof parsed.timeOffsetMinutes !== 'number') {
      parsed.timeOffsetMinutes = 0;
    }
    return parsed;
  } catch {
    return createInitialSeedState();
  }
}

export function savePersistedState(state: SkillSwapState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
