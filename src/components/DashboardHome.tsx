import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Download,
  Plus,
  Search,
  Trophy,
  Wallet,
} from 'lucide-react';
import {
  calculateFeeSummary,
  formatMoney,
  getDeadlineInfo,
} from '../lib/opportunityUtils';
import {
  STATUS_LABELS,
  type CurrencyCode,
  type Opportunity,
  type SidebarTab,
  type TeamNote,
  type TeamNoteInput,
} from '../types/tracker';
import { QuickNotesSection } from './QuickNotesSection';

interface DashboardHomeProps {
  userName: string;
  currentUserId: string;
  isAdmin: boolean;
  opportunities: Opportunity[];
  notes: TeamNote[];
  notesLoading?: boolean;
  defaultCurrency: CurrencyCode;
  onNavigateTab: (tab: SidebarTab) => void;
  onSelectOpp: (opp: Opportunity) => void;
  onOpenAddModal: () => void;
  onOpenImportModal?: () => void;
  onSeedSamples: () => Promise<void>;
  onSaveNote: (input: TeamNoteInput, existing?: TeamNote) => Promise<void>;
  onToggleNotePinned: (note: TeamNote) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  seeding: boolean;
}

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  userName,
  currentUserId,
  isAdmin,
  opportunities,
  notes,
  notesLoading = false,
  defaultCurrency,
  onNavigateTab,
  onSelectOpp,
  onOpenAddModal,
  onOpenImportModal,
  onSeedSamples,
  onSaveNote,
  onToggleNotePinned,
  onDeleteNote,
  seeding,
}) => {
  const [tableSearch, setTableSearch] = useState('');
  const [tableTypeFilter, setTableTypeFilter] = useState<'all' | 'hackathon' | 'internship'>('all');

  const activeOpps = useMemo(
    () => opportunities.filter((o) => o.status !== 'archived'),
    [opportunities],
  );

  const stats = useMemo(() => {
    const hackCount = activeOpps.filter((o) => o.type === 'hackathon').length;
    const internCount = activeOpps.filter((o) => o.type === 'internship').length;
    const urgentCount = activeOpps.filter((o) => {
      const d = getDeadlineInfo(o.lastDate).daysLeft;
      return d !== null && d >= 0 && d <= 7;
    }).length;

    let paidFees = 0;
    let pendingFees = 0;

    for (const o of activeOpps) {
      const s = calculateFeeSummary(o);
      paidFees += s.paidAmount;
      pendingFees += s.pendingAmount;
    }

    const sortedByDeadline = [...activeOpps].sort((a, b) =>
      (a.lastDate || '9999-12-31').localeCompare(b.lastDate || '9999-12-31'),
    );

    return {
      hackCount,
      internCount,
      urgentCount,
      paidFees,
      pendingFees,
      sortedByDeadline,
    };
  }, [activeOpps]);

  const deadlineRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return stats.sortedByDeadline
      .filter((opp) => {
        if (tableTypeFilter !== 'all' && opp.type !== tableTypeFilter) return false;
        if (!q) return true;
        return (
          opp.title.toLowerCase().includes(q) ||
          opp.organizer.toLowerCase().includes(q) ||
          opp.participants.some((p) => p.name.toLowerCase().includes(q))
        );
      })
      .slice(0, 7);
  }, [stats.sortedByDeadline, tableSearch, tableTypeFilter]);

  const firstName = (userName || 'there').split(' ')[0];

  return (
    <div className="space-y-6">
      {/* Calm Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Your upcoming deadlines, unpaid fees, and quick squad notes at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenImportModal && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 bg-white border border-stone-200/80 rounded-xl hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Download className="w-4 h-4 text-stone-600" />
              Import
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#F25C2A] rounded-xl hover:bg-[#e05222] shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            Add Event
          </button>
        </div>
      </div>

      {activeOpps.length === 0 ? (
        <div className="space-y-6">
          <section className="bg-white border border-stone-200/80 rounded-2xl px-6 py-12 text-center">
            <h2 className="text-base font-semibold text-stone-900">
              Start tracking your squad&apos;s hackathons &amp; internships
            </h2>
            <p className="text-sm text-stone-500 max-w-md mx-auto mt-1.5 leading-relaxed">
              Add an event manually, paste a registration link to auto-fill, or pull listings from
              Unstop and Devpost.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenAddModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#F25C2A] rounded-xl hover:bg-[#e05222] shadow-xs transition-colors cursor-pointer min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                Add Event
              </button>
              {onOpenImportModal && (
                <button
                  type="button"
                  onClick={onOpenImportModal}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors cursor-pointer min-h-[44px]"
                >
                  <Download className="w-4 h-4 text-stone-600" />
                  Import Unstop / Devpost
                </button>
              )}
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedSamples}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
              >
                {seeding ? 'Loading...' : 'Load 3 Starter Examples'}
              </button>
            </div>
          </section>

          <QuickNotesSection
            notes={notes}
            loading={notesLoading}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            onSaveNote={onSaveNote}
            onTogglePinned={onToggleNotePinned}
            onDeleteNote={onDeleteNote}
          />
        </div>
      ) : (
        <>
          {/* 3-Card Essential Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigateTab('urgent')}
              className="bg-white border border-stone-200/80 hover:border-stone-300 rounded-2xl p-5 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-600">Closing Soon</span>
                <CalendarClock
                  className={`w-4 h-4 ${
                    stats.urgentCount > 0 ? 'text-[#F25C2A]' : 'text-stone-400'
                  }`}
                />
              </div>
              <div>
                <p
                  className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                    stats.urgentCount > 0 ? 'text-[#F25C2A]' : 'text-stone-900'
                  }`}
                >
                  {stats.urgentCount}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {stats.urgentCount > 0 ? 'Within next 7 days' : 'Nothing due this week'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('overview')}
              className="bg-white border border-stone-200/80 hover:border-stone-300 rounded-2xl p-5 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-600">Active Events</span>
                <Trophy className="w-4 h-4 text-stone-400" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-stone-900">
                  {activeOpps.length}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {stats.hackCount} {stats.hackCount === 1 ? 'hackathon' : 'hackathons'} ·{' '}
                  {stats.internCount} {stats.internCount === 1 ? 'internship' : 'internships'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('payments')}
              className="bg-white border border-stone-200/80 hover:border-stone-300 rounded-2xl p-5 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-600">Unpaid Fees</span>
                <Wallet className="w-4 h-4 text-stone-400" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-stone-900">
                  {formatMoney(stats.pendingFees, defaultCurrency)}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  {stats.pendingFees > 0
                    ? `${formatMoney(stats.paidFees, defaultCurrency)} settled · Manage →`
                    : 'All settled · View Fees →'}
                </p>
              </div>
            </button>
          </div>

          {/* 2-Column Focus: Upcoming Deadlines + Team Quick Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 bg-white border border-stone-200/80 rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-stone-900">Upcoming Deadlines</h2>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('overview')}
                    className="text-xs font-medium text-stone-500 hover:text-stone-900 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    View all →
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-44">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={tableSearch}
                      onChange={(e) => setTableSearch(e.target.value)}
                      placeholder="Search events..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs text-stone-900 bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 min-h-[36px]"
                    />
                  </div>

                  <select
                    aria-label="Filter upcoming deadlines by type"
                    value={tableTypeFilter}
                    onChange={(e) =>
                      setTableTypeFilter(e.target.value as 'all' | 'hackathon' | 'internship')
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 min-h-[36px]"
                  >
                    <option value="all">All</option>
                    <option value="hackathon">Hackathons</option>
                    <option value="internship">Internships</option>
                  </select>
                </div>
              </div>

              {deadlineRows.length === 0 ? (
                <div className="p-10 text-center text-sm text-stone-500">
                  No events match your search.
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {deadlineRows.map((opp) => {
                    const deadline = getDeadlineInfo(opp.lastDate);
                    const feeSummary = calculateFeeSummary(opp);
                    const deadlineColor =
                      deadline.urgency === 'overdue' || deadline.urgency === 'critical'
                        ? 'text-[#F25C2A] font-semibold'
                        : deadline.urgency === 'soon'
                          ? 'text-amber-700 font-medium'
                          : 'text-stone-600';

                    return (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => onSelectOpp(opp)}
                        className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-stone-50/80 transition-colors cursor-pointer min-h-[56px]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-stone-900 truncate">{opp.title}</p>
                          <p className="text-xs text-stone-500 truncate mt-0.5">
                            {opp.organizer || 'Organizer TBD'} · {STATUS_LABELS[opp.status]}
                          </p>
                        </div>

                        <div className="flex items-center gap-4 shrink-0 text-right">
                          <span className="hidden sm:inline text-xs font-mono tabular-nums text-stone-500">
                            {opp.isFree
                              ? 'Free'
                              : formatMoney(feeSummary.totalTeamFee, opp.currency)}
                          </span>
                          <div>
                            <p className={`text-xs font-mono tabular-nums ${deadlineColor}`}>
                              {deadline.label}
                            </p>
                            {deadline.formattedDate && (
                              <p className="text-[11px] font-mono tabular-nums text-stone-400">
                                {deadline.formattedDate}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="lg:col-span-5">
              <QuickNotesSection
                notes={notes}
                loading={notesLoading}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
                onSaveNote={onSaveNote}
                onTogglePinned={onToggleNotePinned}
                onDeleteNote={onDeleteNote}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
