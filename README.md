# SkillSwap — Peer Skill Exchange & Time-Credit Platform

> **Roll Number:** `2601030099` · **No Login Required** · **100% Offline Browser Persistence (`localStorage`)**

SkillSwap is an interactive 3D peer-to-peer skill exchange platform where students teach what they know, learn what they need, and trade **time credits** instead of money. Every credit is tracked in an auditable transaction ledger, session slots are protected against clashes and invalid actions, and cancellations follow a strict 2-hour fairness policy.

---

## Table of Contents

- [Core Modules](#core-modules)
- [Strict Business & Time-Credit Rules](#strict-business--time-credit-rules)
- [3D Visuals & Performance Architecture](#3d-visuals--performance-architecture)
- [Offline AI Skill Assistant](#offline-ai-skill-assistant)
- [Demo Clock Simulator & Pre-Loaded Test Scenarios](#demo-clock-simulator--pre-loaded-test-scenarios)
- [Pre-Seeded Demo Members](#pre-seeded-demo-members)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)

---

## Core Modules

### 1. Skill Marketplace (`MarketplaceView`)
- **14 Pre-Seeded Skill Offers** across 6 categories (`Programming`, `Languages`, `Music`, `Design`, `Academics`, `Career`) and 3 levels (`Beginner`, `Intermediate`, `Advanced`), in `30` or `60` minute sessions costing `1–5` credits.
- **Combined Search, Filters & Sorting**: Search by skill title or mentor name, filter simultaneously by Category and Level, and sort by **Rating (High to Low)**, **Credits (Low to High)**, **Credits (High to Low)**, or **Most Open Slots**.
- **Personalized Recommendations**: Highlights top open peer offers tailored to the active member's past booking categories and peer ratings.
- **Fully Booked Enforcement**: Offers with zero open future slots (e.g., *Technical Resume Review & Mock Screening* and *Circle of Fifths & Ear Training*) display **Fully Booked** and cannot be booked.

### 2. Credit Wallet & Ledger (`WalletView`)
- **10 Starting Credits**: Every member starts with `10` time credits.
- **Strict Ledger Reconciliation**: Live balance is always derived directly as:
  $$\text{Balance} = \text{Starting Credits} + \sum \text{Ledger Entries}$$
- **Full Audit Ledger**: Records every `Booking` debit (`-cost`), `Refund` credit (`+refund`), and teaching `Earning` (`+cost`) with timestamps, booking IDs, and notes.
- **Interactive 3D Credit Vault**: Drag-to-rotate 3D gold coin stack that animates taller or shorter as credits change.
- **RFC-4180 CSV Export**: Download the active member's complete ledger and running balance as a `.csv` file.

### 3. Session Booking & Validation (`BookingModal`)
- Inspect available, taken, past, and overlapping time slots for any offer before confirming.
- Enforces **5 strict booking blocks** with clear error alerts:
  1. **Insufficient Credits** — Blocks booking if `balance < offer.creditCost`.
  2. **Unavailable / Past Slot** — Blocks slots already booked by another learner or whose start time has already passed.
  3. **Maximum 3 Active Bookings** — Blocks booking if the learner already holds `3` active (`Booked`) sessions.
  4. **Time Overlap Conflict** — Blocks booking if the slot overlaps with any of the learner's active bookings.
  5. **Self-Booking Guard** — Blocks mentors from booking their own skill offers.

### 4. My Sessions (`MySessionsView`)
- Switch between **Session List** (filterable by `All`, `Booked`, `Completed`, `Cancelled`) and an **Upcoming Calendar** grouped chronologically by day.
- **Live Refund Preview & Cancellation**: Displays the exact credit refund before cancelling (`>= 2h` vs `< 2h`) and reopens the cancelled time slot immediately.
- **One-Time Peer Rating**: Rate `Completed` sessions from `1–5` stars with an optional review comment; updates the offer's average rating and blocks duplicate ratings.
- **Cancellation Guards**: Blocks cancelling sessions that are already `Completed` or `Cancelled`.

### 5. Mentor Desk & Leaderboard (`MentorDeskView`)
- **Create New Skill Offer**: Validates title length (`>= 3`), description length (`>= 10`), category, level, duration (`30` or `60` min), credit cost (`1–5` credits), and requires at least one non-duplicate future slot within the next 7 days (with `+4 hours`, `+1 day`, and `+2 days` quick-add helpers).
- **Chronological Bookings Queue**: Incoming bookings are sorted by start time.
- **Start-Time Completion Guard**: Mentors can mark a `Booked` session as `Completed` **only after its start time has passed** (never early and never if `Cancelled`). Credits transfer to the mentor's wallet (`Earning`) solely upon completion.
- **Mentor Leaderboard**: Ranks all members live by completed teaching sessions, average rating, and total credits earned.

---

## Strict Business & Time-Credit Rules

| Rule | Exact Behavior |
| :--- | :--- |
| **Starting Balance** | `10` credits per member |
| **Active Booking Cap** | Maximum `3` concurrent `Booked` sessions per learner |
| **Booking Debit** | Full `creditCost` deducted immediately upon booking |
| **Cancellation (`>= 2h` before start)** | `100%` full credit refund; time slot reopens immediately |
| **Cancellation (`< 2h` before start)** | `Math.floor(creditCost * 0.5)` (`50%` rounded down); time slot reopens immediately |
| **Mentor Payout** | `+creditCost` credited to mentor wallet **only** when marked `Completed` after start time |
| **Session Rating** | Allowed once per `Completed` booking (`1–5` stars); blocked afterward |
| **Persistence** | Stored locally in `localStorage` under `skillswap_platform_state_v1` |

---

## 3D Visuals & Performance Architecture

Built on a dark futuristic glassmorphic theme (`#0F172A` deep navy canvas with indigo `#6366F1`, teal `#14B8A6`, and orange `#F97316` accents):

- **3D Hero Orbit Scene (`HeroScene3D`)**: Floating skill spheres and rounded cubes orbiting a central glowing time-credit coin with subtle cursor parallax and native Three.js `RoomEnvironment` studio reflections.
- **3D Rotating Balance Coin (`CreditCoin3D`)**: Displays the active member's live balance directly on procedural embossed gold coin textures.
- **3D Tilt Marketplace Cards & Shared Offscreen Category Icons (`CategoryIcon3D`)**: Cards tilt smoothly toward the cursor, while all 14+ category badges share a **single singleton WebGL offscreen renderer** capped at ~30fps and blitted to 2D canvases—preventing WebGL context exhaustion.
- **3D Coin Burst (`BookingBurst3D`)**: Instanced 3D coin/confetti celebration on successful session booking.
- **Safe Fallbacks**: Lazy-loaded 3D canvases wrapped in `CanvasBoundary`, automatic WebGL/software-GL capability checks, mobile complexity scaling, and full support for `prefers-reduced-motion`.

---

## Offline AI Skill Assistant

A collapsible floating **AI Skill Assistant** launcher sits in the bottom-right corner without obscuring page controls or footer content:

- **100% Offline & Keyless**: Reads live `localStorage` data (`skillswap_platform_state_v1`) directly on every query—reflecting new bookings, cancellations, completions, new offers, and member switches immediately.
- **Quick-Action Chips**:
  - `Recommend skills for me`
  - `Offers under 3 credits`
  - `Check my wallet & limits`
  - `Explain cancellation rules`
- **Natural Search**: Understands queries for mentors (`"What does Elena teach?"`), categories & levels (`"Music beginner"`), session durations (`"30 min"`), keywords (`"guitar slots"`, `"Python"`), and `"fully booked"` status, with direct **Book Slot** and view navigation buttons.

---

## Demo Clock Simulator & Pre-Loaded Test Scenarios

The hero banner includes a **Demo Clock** simulator (`Live`, `+3.5h`, `+6h`, and `+1h` increments) alongside pre-seeded test bookings under **Rohan Kapoor** so every time-sensitive rule can be demonstrated immediately:

| Booking ID | Offer | Learner -> Mentor | Cost | Initial Offset | What It Demonstrates |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `BK-0001` | Circle of Fifths & Ear Training | Rohan -> Elena | `2 cr` | `-24h` (`Completed`) | One-time rating flow & duplicate-rating block |
| `BK-0002` | Python Data Cleaning with Pandas | Rohan -> Zaid | `2 cr` | `-45m` (`Booked`) | Switch to **Zaid** -> **Mentor Desk** to mark `Completed` right away |
| `BK-0003` | Spanish Conversation & Listening Fluency | Rohan -> Elena | `3 cr` | `+55m` (`Booked`) | `< 2h` cancellation rule -> `Math.floor(3 * 0.5) = 1 cr` refund + slot reopens |
| `BK-0004` | TypeScript & React State Patterns | Rohan -> Aarav | `3 cr` | `+5h` (`Booked`) | `Live`: `100%` (`3 cr`) refund; toggle **`+3.5h`** to cross inside `< 2h` (`1 cr`); toggle **`+6h`** for **Aarav** to mark `Completed` |

---

## Pre-Seeded Demo Members

Switch between any member anytime from the header dropdown (no sign-in required):

| Member | Department | Starting Balance | Initial Role in Demo Scenarios |
| :--- | :--- | :---: | :--- |
| **Aarav Mehta** | Computer Science (3rd Year) | `10 cr` | Clean slate learner; mentor of `BK-0004` (`+5h` slot) & `slot-git-1` (`-3h` past slot) |
| **Maya Lin** | Interaction Design (2nd Year) | `4 cr` | Holds `2/3` active bookings (`day2_14PM`, `day3_16PM`) — ideal for testing **Insufficient Credits** (`5 cr` offer) and **Time Overlap** |
| **Rohan Kapoor** | Electrical Engineering (4th Year) | `2 cr` | Holds `3/3` active bookings — ideal for testing **3-Booking Limit**, **<2h vs >=2h Refunds**, and **Rating** (`BK-0001`) |
| **Elena Vance** | Modern Languages & Music (3rd Year) | `10 cr` | Mentor of *Spanish Conversation* (`BK-0003`) and *Circle of Fifths* |
| **Zaid Siddiqui** | Data Science (3rd Year) | `10 cr` | Mentor of *Python Data Cleaning* (`BK-0002`, started `-45m` ago — ready to mark Completed) |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling & Animation:** Tailwind CSS v4 (`@tailwindcss/vite`), `motion`, `lucide-react`
- **3D Rendering:** Three.js (`three`), React Three Fiber (`@react-three/fiber`)
- **State & Persistence:** Pure functional TypeScript domain engine + Browser `localStorage`

---

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx                         # Main layout, Demo Clock state, view router, modals & footer
    ├── index.css                       # Global Tailwind v4 & dark theme styles
    ├── main.tsx                        # React root mount
    ├── types/
    │   └── skillswap.ts                # Core domain types & enums
    ├── data/
    │   └── seedData.ts                 # 5 demo members, 14 offers, bookings, reconciled ledger & localStorage helpers
    ├── engine/
    │   ├── skillSwapEngine.ts          # Booking validation, 2h refund math, completion, ratings & CSV export
    │   └── skillAssistantEngine.ts     # Offline NLP/intent router reading live localStorage state
    ├── utils/
    │   ├── categoryStyles.ts           # Per-category color tokens
    │   └── webglSupport.ts             # WebGL/software-GL detection & reduced-motion capabilities hook
    ├── three/
    │   ├── BookingBurst3D.tsx          # Instanced 3D booking confirmation burst
    │   ├── CanvasBoundary.tsx          # React ErrorBoundary for WebGL canvases
    │   ├── CategoryIcon3D.tsx          # Shared singleton offscreen 3D icon renderer
    │   ├── CreditCoin3D.tsx            # Rotating 3D credit balance coin
    │   ├── HeroScene3D.tsx             # 3D orbital hero scene with mouse parallax
    │   ├── StudioEnvironment.tsx       # Procedural Three.js RoomEnvironment PMREM setup
    │   ├── WalletCoinStack3D.tsx       # Interactive 3D credit stack with native OrbitControls
    │   └── coinTextures.ts             # Procedural canvas-textured embossed coin faces
    └── components/
        ├── BookingModal.tsx            # Slot selector & 5-rule validation feedback dialog
        ├── Header.tsx                  # Sticky navigation bar & demo member switcher
        ├── LandingBanner.tsx           # 3D hero banner, roll number editor, Demo Clock & Reset Demo
        ├── MarketplaceView.tsx         # Search, filters, sorting, recommendations & 3D tilt offer grid
        ├── MentorDeskView.tsx          # Offer creation form, incoming booking queue & leaderboard
        ├── MySessionsView.tsx          # Session list, upcoming calendar, 2h cancellations & star ratings
        ├── SkillAssistantWidget.tsx    # Collapsible bottom-right offline AI Skill Assistant UI
        └── WalletView.tsx              # 3D coin stack vault, breakdown metrics, ledger & CSV export
```

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (recommended `20+` or `22+`)
- **npm** `9+`

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on http://localhost:3000)
npm run dev
```

### Type Checking & Production Build

```bash
# Run TypeScript type check
npm run lint

# Build production bundle to dist/
npm run build

# Preview production build locally
npm run preview
```

> **Note:** All application data is stored locally in `localStorage` (`skillswap_platform_state_v1`). Use the **Reset Demo** button in the hero banner at any time to restore the initial 5 members, 14 offers, and live-offset test bookings.
