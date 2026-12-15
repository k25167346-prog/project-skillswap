import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Clock,
  Eye,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  MarketplaceSort,
  Member,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from '../types/skillswap';
import {
  getMemberById,
  getOfferAverageRating,
  getOpenFutureSlots,
  getRecommendedOffers,
  isOfferFullyBooked,
} from '../engine/skillSwapEngine';
import { getCategoryTagClasses } from '../utils/categoryStyles';
import { CategoryIcon3D } from '../three/CategoryIcon3D';
import { useGraphicsCapabilities } from '../utils/webglSupport';

interface MarketplaceViewProps {
  state: SkillSwapState;
  activeMember: Member;
  nowMs: number;
  onInspectOffer: (offer: SkillOffer) => void;
}

interface TiltCardProps {
  children: React.ReactNode;
  enableTilt: boolean;
  className?: string;
}

const TiltSkillCard: React.FC<TiltCardProps> = ({ children, enableTilt, className = '' }) => {
  const cardRef = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!enableTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 11;
    const rx = -(py - 0.5) * 11;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    if (!enableTilt) return;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        enableTilt
          ? {
              transform: tilt.active
                ? `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(8px)`
                : 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
              transition: tilt.active
                ? 'transform 90ms ease-out, box-shadow 200ms ease-out, border-color 200ms ease-out'
                : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 250ms ease-out, border-color 200ms ease-out',
              transformStyle: 'preserve-3d',
            }
          : undefined
      }
      className={`relative overflow-hidden ${className}`}
    >
      {enableTilt && tilt.active && (
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(99, 102, 241, 0.16), transparent 55%)`,
          }}
          className="pointer-events-none absolute inset-0 z-0"
        />
      )}
      <div className="relative z-10 flex h-full flex-col justify-between">{children}</div>
    </article>
  );
};

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  state,
  activeMember,
  nowMs,
  onInspectOffer,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | SkillCategory>('ALL');
  const [levelFilter, setLevelFilter] = useState<'ALL' | SkillLevel>('ALL');
  const [sortBy, setSortBy] = useState<MarketplaceSort>('rating-desc');

  const gfx = useGraphicsCapabilities();
  const enableTilt = !gfx.prefersReducedMotion && !gfx.isMobileViewport;

  const recommendations = useMemo(
    () => getRecommendedOffers(state, activeMember.id, nowMs),
    [state, activeMember.id, nowMs],
  );

  const filteredOffers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return state.offers
      .filter((offer) => {
        if (categoryFilter !== 'ALL' && offer.category !== categoryFilter) {
          return false;
        }
        if (levelFilter !== 'ALL' && offer.level !== levelFilter) {
          return false;
        }
        if (query.length > 0) {
          const mentor = getMemberById(state, offer.mentorId);
          const mentorName = mentor?.name.toLowerCase() ?? '';
          const titleMatch = offer.title.toLowerCase().includes(query);
          const mentorMatch = mentorName.includes(query);
          if (!titleMatch && !mentorMatch) {
            return false;
          }
        }
        return true;
      })
      .slice()
      .sort((a, b) => {
        if (sortBy === 'cost-asc') {
          return a.creditCost - b.creditCost;
        }
        if (sortBy === 'cost-desc') {
          return b.creditCost - a.creditCost;
        }
        if (sortBy === 'slots-desc') {
          return getOpenFutureSlots(b, nowMs).length - getOpenFutureSlots(a, nowMs).length;
        }
        const rA = getOfferAverageRating(a);
        const rB = getOfferAverageRating(b);
        if (rB.average !== rA.average) {
          return rB.average - rA.average;
        }
        return rB.count - rA.count;
      });
  }, [state, searchQuery, categoryFilter, levelFilter, sortBy, nowMs]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || categoryFilter !== 'ALL' || levelFilter !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setLevelFilter('ALL');
    setSortBy('rating-desc');
  };

  return (
    <div className="space-y-8">
      {/* Recommended for You */}
      {recommendations.length > 0 && (
        <section aria-labelledby="recommended-heading" className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="recommended-heading"
              className="inline-flex items-center gap-2 text-base font-bold text-white"
            >
              <Sparkles className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              <span>Recommended for {activeMember.name}</span>
            </h2>
            <span className="text-xs font-medium text-slate-400">
              Based on past bookings &amp; peer ratings
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {recommendations.map(({ offer, reason }) => {
              const mentor = getMemberById(state, offer.mentorId);
              const { average, count } = getOfferAverageRating(offer);
              const openCount = getOpenFutureSlots(offer, nowMs).length;
              return (
                <button
                  key={offer.id}
                  type="button"
                  onClick={() => onInspectOffer(offer)}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900/65 p-5 text-left shadow-lg backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-indigo-400/50 hover:shadow-indigo-950/50 active:scale-[0.99]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getCategoryTagClasses(offer.category)}`}
                      >
                        {offer.category}
                      </span>
                      <span className="text-[11px] font-semibold text-indigo-300">
                        {reason}
                      </span>
                    </div>
                    <div className="text-base font-bold text-white group-hover:text-indigo-300">
                      {offer.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                      <span>{mentor?.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{offer.durationMinutes} min</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-slate-200">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {count > 0 ? `${average.toFixed(1)} (${count})` : 'Unrated'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                    <span className="font-mono font-bold tabular-nums text-teal-400">
                      {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-orange-400 group-hover:text-orange-300">
                      <span className="tabular-nums">{openCount} open</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filters & Sort Controls */}
      <section aria-label="Marketplace search and filters" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">
              Skill Marketplace
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Showing <span className="font-mono font-semibold tabular-nums text-indigo-400">{filteredOffers.length}</span> of{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-200">{state.offers.length}</span> peer skill offers
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 self-start rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-300 transition-all hover:bg-indigo-500/25 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear all filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 rounded-2xl border border-white/10 bg-slate-900/65 p-4 shadow-lg backdrop-blur-md sm:grid-cols-2 lg:grid-cols-12">
          {/* Search input */}
          <div className="lg:col-span-5">
            <label
              htmlFor="marketplace-search"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Search by skill or mentor
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-400"
                aria-hidden="true"
              />
              <input
                id="marketplace-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. TypeScript, Guitar, Maya Lin..."
                className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
              />
            </div>
          </div>

          {/* Category filter */}
          <div className="lg:col-span-3">
            <label
              htmlFor="category-filter"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Category
            </label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | SkillCategory)}
              className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              <option value="ALL" className="bg-slate-900">All Categories</option>
              {Object.values(SkillCategory).map((cat) => (
                <option key={cat} value={cat} className="bg-slate-900">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Level filter */}
          <div className="lg:col-span-2">
            <label
              htmlFor="level-filter"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Level
            </label>
            <select
              id="level-filter"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as 'ALL' | SkillLevel)}
              className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              <option value="ALL" className="bg-slate-900">All Levels</option>
              {Object.values(SkillLevel).map((lvl) => (
                <option key={lvl} value={lvl} className="bg-slate-900">
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Sort selector */}
          <div className="lg:col-span-2">
            <label
              htmlFor="sort-select"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Sort by
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as MarketplaceSort)}
              className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 text-sm text-white focus:border-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              <option value="rating-desc" className="bg-slate-900">Rating: High to Low</option>
              <option value="cost-asc" className="bg-slate-900">Credits: Low to High</option>
              <option value="cost-desc" className="bg-slate-900">Credits: High to Low</option>
              <option value="slots-desc" className="bg-slate-900">Most Open Slots</option>
            </select>
          </div>
        </div>
      </section>

      {/* 3D Tilt Glassmorphism Offer Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900/65 px-6 py-14 text-center shadow-lg backdrop-blur-md">
          <SlidersHorizontal className="mx-auto h-9 w-9 text-indigo-400" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-white">
            No skill offers match your current filters
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Try clearing your search query or switching to All Categories and All Levels.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-500 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-500/30 transition-all duration-150 hover:bg-indigo-600 active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer) => {
            const mentor = getMemberById(state, offer.mentorId);
            const openSlots = getOpenFutureSlots(offer, nowMs);
            const fullyBooked = isOfferFullyBooked(offer, nowMs);
            const isOwnOffer = offer.mentorId === activeMember.id;
            const { average, count } = getOfferAverageRating(offer);

            return (
              <TiltSkillCard
                key={offer.id}
                enableTilt={enableTilt}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900/65 p-5 shadow-xl shadow-slate-950/40 backdrop-blur-md hover:border-indigo-400/45 hover:shadow-2xl hover:shadow-indigo-950/50"
              >
                <div className="space-y-3">
                  {/* Top row: 3D Category Icon + Colored Tag + Metadata */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <CategoryIcon3D
                        category={offer.category}
                        reducedMotion={gfx.prefersReducedMotion || gfx.isLowEndDevice}
                      />
                      <div className="space-y-1">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getCategoryTagClasses(offer.category)}`}
                        >
                          {offer.category}
                        </span>
                        <div className="flex items-center gap-1 text-xs font-medium text-slate-400">
                          <span>{offer.level}</span>
                          <span aria-hidden="true">·</span>
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span className="tabular-nums">{offer.durationMinutes} min</span>
                        </div>
                      </div>
                    </div>

                    {isOwnOffer && (
                      <span className="rounded-full border border-indigo-400/30 bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200 whitespace-nowrap">
                        Your Offer
                      </span>
                    )}
                  </div>

                  {/* Primary Title */}
                  <h3 className="text-lg font-bold leading-snug text-white">
                    {offer.title}
                  </h3>

                  {/* Description */}
                  <p className="line-clamp-2 text-sm leading-relaxed text-slate-300">
                    {offer.description}
                  </p>
                </div>

                {/* Footer details */}
                <div className="mt-5 space-y-4 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-semibold text-white">
                        {mentor?.name ?? 'Unknown Mentor'}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                        <Star
                          className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        {count > 0 ? (
                          <span className="font-medium tabular-nums text-slate-200">
                            {average.toFixed(1)}{' '}
                            <span className="text-slate-400">
                              ({count} {count === 1 ? 'review' : 'reviews'})
                            </span>
                          </span>
                        ) : (
                          <span>No ratings yet</span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono text-base font-bold tabular-nums text-teal-400">
                        {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                      </div>
                      <div
                        className={`text-xs font-semibold tabular-nums ${
                          fullyBooked ? 'text-red-400' : 'text-teal-300'
                        }`}
                      >
                        {fullyBooked
                          ? 'Fully Booked'
                          : `${openSlots.length} open ${openSlots.length === 1 ? 'slot' : 'slots'}`}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectOffer(offer)}
                    disabled={fullyBooked}
                    className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                      fullyBooked
                        ? 'cursor-not-allowed border border-white/5 bg-slate-800/60 text-slate-500'
                        : isOwnOffer
                          ? 'border border-indigo-400/30 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30'
                          : 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 hover:from-orange-600 hover:to-amber-600'
                    }`}
                  >
                    {fullyBooked ? (
                      <span>Fully Booked</span>
                    ) : isOwnOffer ? (
                      <>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>Inspect Offer Slots</span>
                      </>
                    ) : (
                      <>
                        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                        <span>Book Session</span>
                      </>
                    )}
                  </button>
                </div>
              </TiltSkillCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
