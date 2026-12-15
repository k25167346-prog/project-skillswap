import React, { Suspense } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Compass,
  Download,
  ReceiptText,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { LedgerEntryType, Member, SkillSwapState } from '../types/skillswap';
import {
  formatSlotDateTime,
  generateLedgerCsv,
  getMemberBalance,
  getMemberLedger,
} from '../engine/skillSwapEngine';
import { useGraphicsCapabilities } from '../utils/webglSupport';
import { CanvasBoundary } from '../three/CanvasBoundary';

const WalletCoinStack3D = React.lazy(() => import('../three/WalletCoinStack3D'));

interface WalletViewProps {
  state: SkillSwapState;
  activeMember: Member;
  onBrowseMarketplace: () => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  state,
  activeMember,
  onBrowseMarketplace,
}) => {
  const entries = getMemberLedger(state, activeMember.id);
  const balance = getMemberBalance(activeMember, state.ledger);
  const gfx = useGraphicsCapabilities();

  const totalSpent = entries
    .filter((e) => e.type === LedgerEntryType.Booking)
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);

  const totalRefunded = entries
    .filter((e) => e.type === LedgerEntryType.Refund)
    .reduce((sum, e) => sum + e.amount, 0);

  const totalEarned = entries
    .filter((e) => e.type === LedgerEntryType.Earning)
    .reduce((sum, e) => sum + e.amount, 0);

  const netLedgerDelta = entries.reduce((sum, e) => sum + e.amount, 0);

  const handleExportCsv = () => {
    const csv = generateLedgerCsv(activeMember, state.ledger);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = activeMember.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `skillswap-ledger-${safeName}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const staticStackFallback = (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/40 bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/20">
        <Coins className="h-8 w-8" aria-hidden="true" />
      </div>
      <div className="font-mono text-sm font-bold text-teal-300">
        {balance} Coins Stacked
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Header & CSV Export */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            Credit Wallet — {activeMember.name}
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Every booking, cancellation refund, and teaching earning is permanently recorded below.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex h-10 items-center gap-2 self-start rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition-all duration-150 hover:bg-indigo-600 active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Interactive 3D Coin Stack + Summary Metrics */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 3D Coin Stack Showcase */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-teal-400/30 bg-slate-900/75 p-5 shadow-xl backdrop-blur-md lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                3D Credit Vault
              </div>
              <div className="mt-0.5 font-mono text-3xl font-extrabold tabular-nums text-white">
                {balance} cr
              </div>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs tabular-nums text-slate-300">
              {activeMember.startingCredits} start{' '}
              {netLedgerDelta >= 0 ? `+ ${netLedgerDelta}` : `- ${Math.abs(netLedgerDelta)}`}
            </span>
          </div>

          <div className="my-2 h-56 w-full">
            {gfx.shouldRenderFull3D ? (
              <CanvasBoundary fallback={staticStackFallback}>
                <Suspense fallback={staticStackFallback}>
                  <WalletCoinStack3D balance={balance} isSoftwareGl={gfx.isSoftwareGl} />
                </Suspense>
              </CanvasBoundary>
            ) : (
              staticStackFallback
            )}
          </div>

          <div className="text-center text-xs text-slate-400">
            {gfx.shouldRenderFull3D
              ? 'Drag to rotate · Stack height reflects live credit balance'
              : 'Stack reflects live credit balance'}
          </div>
        </div>

        {/* 3 Breakdown Glass Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-1">
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/65 p-5 shadow-lg backdrop-blur-md">
            <div>
              <div className="text-xs font-semibold text-slate-400">
                Credits Earned (Teaching)
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-teal-400">
                +{totalEarned} cr
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Credited when sessions are completed
              </div>
            </div>
            <span className="rounded-2xl border border-teal-400/25 bg-teal-500/15 p-3 text-teal-300">
              <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/65 p-5 shadow-lg backdrop-blur-md">
            <div>
              <div className="text-xs font-semibold text-slate-400">
                Credits Spent (Bookings)
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
                -{totalSpent} cr
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Deducted immediately on booking
              </div>
            </div>
            <span className="rounded-2xl border border-red-400/25 bg-red-500/15 p-3 text-red-300">
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/65 p-5 shadow-lg backdrop-blur-md">
            <div>
              <div className="text-xs font-semibold text-slate-400">
                Refunds Received
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-orange-300">
                +{totalRefunded} cr
              </div>
              <div className="mt-1 text-xs text-slate-400">
                100% before 2h · 50% floor inside 2h
              </div>
            </div>
            <span className="rounded-2xl border border-orange-400/25 bg-orange-500/15 p-3 text-orange-300">
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <section
        aria-labelledby="ledger-heading"
        className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/65 shadow-xl backdrop-blur-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            <h3 id="ledger-heading" className="text-base font-bold text-white">
              Transaction Ledger
            </h3>
          </div>
          <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-indigo-200">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'} + {activeMember.startingCredits} cr starting grant
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Wallet className="mx-auto h-9 w-9 text-indigo-400" aria-hidden="true" />
            <h4 className="mt-3 text-base font-bold text-white">No transactions yet</h4>
            <p className="mt-1 text-sm text-slate-400">
              {activeMember.name} still has the full starting balance of {activeMember.startingCredits} time credits.
            </p>
            <button
              type="button"
              onClick={onBrowseMarketplace}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 text-sm font-semibold text-white shadow-md shadow-orange-500/25 transition-all duration-150 hover:from-orange-600 hover:to-amber-600 active:scale-[0.98]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Browse Skill Marketplace</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-slate-950/40 text-xs font-bold text-slate-300">
                  <th className="px-6 py-3.5">Date &amp; Time</th>
                  <th className="px-6 py-3.5">Type</th>
                  <th className="px-6 py-3.5">Session</th>
                  <th className="px-6 py-3.5">Details</th>
                  <th className="px-6 py-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {entries.map((entry) => {
                  const isPositive = entry.amount > 0;
                  const isZero = entry.amount === 0;
                  const typeBadgeClass =
                    entry.type === LedgerEntryType.Earning
                      ? 'border border-emerald-400/30 bg-emerald-500/20 text-emerald-200'
                      : entry.type === LedgerEntryType.Refund
                        ? 'border border-amber-400/30 bg-amber-500/20 text-amber-200'
                        : 'border border-indigo-400/30 bg-indigo-500/20 text-indigo-200';

                  return (
                    <tr key={entry.id} className="transition-colors hover:bg-white/5">
                      <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs tabular-nums text-slate-400">
                        {formatSlotDateTime(entry.timestampISO)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-3.5">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${typeBadgeClass}`}>
                          {entry.type}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="font-semibold text-white">{entry.offerTitle}</div>
                        <div className="font-mono text-xs text-slate-400">{entry.bookingId}</div>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-300">{entry.note}</td>
                      <td
                        className={`whitespace-nowrap px-6 py-3.5 text-right font-mono font-bold tabular-nums ${
                          isPositive
                            ? 'text-teal-400'
                            : isZero
                              ? 'text-slate-400'
                              : 'text-red-400'
                        }`}
                      >
                        {isPositive ? `+${entry.amount}` : entry.amount} cr
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-950/35">
                  <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-slate-400">
                    Account Start
                  </td>
                  <td className="whitespace-nowrap px-6 py-3.5">
                    <span className="inline-flex items-center rounded-full border border-teal-400/30 bg-teal-500/20 px-2.5 py-0.5 text-xs font-semibold text-teal-200">
                      Starting Grant
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-xs font-medium text-slate-300">Welcome grant</td>
                  <td className="px-6 py-3.5 text-xs text-slate-400">Initial member allocation</td>
                  <td className="whitespace-nowrap px-6 py-3.5 text-right font-mono font-bold tabular-nums text-teal-400">
                    +{activeMember.startingCredits} cr
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
