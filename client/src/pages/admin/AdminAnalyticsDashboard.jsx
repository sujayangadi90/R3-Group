import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  ChevronDown,
  ArrowLeft,
  Filter,
  ArrowRightCircle,
  AlertTriangle,
  Inbox,
  Star,
  RotateCcw,
} from 'lucide-react';
import { api } from '../../services/api';

const STAGE_COLORS = {
  New: {
    bar: 'bg-emerald-500',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  Contacted: {
    bar: 'bg-blue-500',
    pill: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  Discussion: {
    bar: 'bg-amber-400',
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  'Site Visit': {
    bar: 'bg-purple-500',
    pill: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  Negotiation: {
    bar: 'bg-orange-500',
    pill: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  Closed: {
    bar: 'bg-emerald-600',
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  Lost: {
    bar: 'bg-rose-500',
    pill: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

const SOURCE_CHART_PALETTE = [
  '#4A6577',
  '#7BAFD4',
  '#C8A882',
  '#B58A3A',
  '#34D399',
  '#A78BFA',
  '#F59E0B',
  '#F472B6',
];

const PROPERTY_RANK_COLORS = [
  'bg-[#4A6577]',
  'bg-[#7BAFD4]',
  'bg-[#7895A8]',
  'bg-[#C8A882]',
  'bg-[#B58A3A]',
];

function formatCurrentMonthLabel() {
  const now = new Date();
  return now.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function formatLastMonthLabel() {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return lastMonth.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

const SourcePieChart = ({ data }) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const total = data.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return (
      <div className="w-36 h-36 mx-auto rounded-full bg-surface-container flex items-center justify-center text-xs text-charcoal-500 font-medium">
        No Data
      </div>
    );
  }

  const size = 156;
  const cx = size / 2;
  const cy = size / 2;
  const r = 64;

  // Single 100% source renders a full circle
  if (data.length === 1) {
    return (
      <div className="relative flex items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-sm">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill={SOURCE_CHART_PALETTE[0]}
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        </svg>
      </div>
    );
  }

  let cumulativeAngle = -Math.PI / 2; // Start at 12 o'clock

  const slices = data.map((item, idx) => {
    const fraction = item.count / total;
    const angle = fraction * Math.PI * 2;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle = endAngle;

    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArcFlag = angle > Math.PI ? 1 : 0;

    const pathData = [
      `M ${cx} ${cy}`,
      `L ${x1} ${y1}`,
      `A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      'Z',
    ].join(' ');

    return {
      ...item,
      pathData,
      color: SOURCE_CHART_PALETTE[idx % SOURCE_CHART_PALETTE.length],
    };
  });

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        {slices.map((slice, idx) => (
          <path
            key={slice.source}
            d={slice.pathData}
            fill={slice.color}
            stroke="#FFFFFF"
            strokeWidth="2"
            onMouseEnter={() => setHoveredIndex(idx)}
            onMouseLeave={() => setHoveredIndex(null)}
            className="transition-transform duration-200 origin-center cursor-pointer"
            style={{
              transform: hoveredIndex === idx ? 'scale(1.04)' : 'scale(1)',
              opacity: hoveredIndex !== null && hoveredIndex !== idx ? 0.78 : 1,
            }}
          />
        ))}
      </svg>
      {hoveredIndex !== null && slices[hoveredIndex] && (
        <div className="mt-1 px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-semibold shadow-sm">
          {slices[hoveredIndex].source}: {slices[hoveredIndex].count} ({slices[hoveredIndex].percentage}%)
        </div>
      )}
    </div>
  );
};

const AnalyticsSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white rounded-2xl border border-surface-border p-5 h-32">
          <div className="h-3.5 w-24 bg-surface-container rounded mb-4" />
          <div className="h-8 w-16 bg-surface-container rounded mb-3" />
          <div className="h-3 w-36 bg-surface-container rounded" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-6 bg-white rounded-2xl border border-surface-border p-6 h-80">
        <div className="h-4 w-48 bg-surface-container rounded mb-6" />
        <div className="space-y-4">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="h-3.5 bg-surface-container rounded" />
          ))}
        </div>
      </div>
      <div className="lg:col-span-3 bg-white rounded-2xl border border-surface-border p-6 h-80">
        <div className="h-4 w-36 bg-surface-container rounded mb-6" />
        <div className="space-y-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-6 bg-surface-container rounded" />
          ))}
        </div>
      </div>
      <div className="lg:col-span-3 bg-white rounded-2xl border border-surface-border p-6 h-80">
        <div className="h-4 w-32 bg-surface-container rounded mb-6" />
        <div className="w-36 h-36 mx-auto rounded-full bg-surface-container mb-5" />
        <div className="space-y-2">
          <div className="h-3 bg-surface-container rounded" />
          <div className="h-3 bg-surface-container rounded" />
        </div>
      </div>
    </div>
    <div className="bg-white rounded-2xl border border-surface-border p-6 h-56">
      <div className="h-4 w-52 bg-surface-container rounded mb-5" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-10 bg-surface-container rounded" />
        ))}
      </div>
    </div>
  </div>
);

export const AdminAnalyticsDashboard = ({ onNavigateToDesk }) => {
  const [range, setRange] = useState('thisMonth');
  const [source, setSource] = useState('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    if (range === 'custom' && (!customStartDate || !customEndDate)) {
      return;
    }

    setLoading(true);
    setError('');
    try {
      const params = { range, source };
      if (range === 'custom') {
        params.startDate = customStartDate;
        params.endDate = customEndDate;
      }
      const res = await api.getEnquiriesAnalytics(params);
      if (res.success && res.data) {
        setAnalytics(res.data);
      } else {
        setError(res.message || 'Failed to load analytics data.');
      }
    } catch (err) {
      setError('Unable to reach analytics service.');
    } finally {
      setLoading(false);
    }
  }, [range, source, customStartDate, customEndDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleResetFilters = () => {
    setRange('thisMonth');
    setSource('all');
    setCustomStartDate('');
    setCustomEndDate('');
  };

  const availableSources = analytics?.availableSources || [];
  const kpis = analytics?.kpis || {
    totalLeads: 0,
    changePercent: 0,
    comparisonLabel: 'from last month',
    needFollowUp: 0,
    activeDeals: 0,
    closedDeals: 0,
    lostDeals: 0,
  };
  const stageBreakdown = analytics?.stageBreakdown || [];
  const bottleneck = analytics?.bottleneck || null;
  const topProperties = analytics?.topProperties || [];
  const leadsBySource = analytics?.leadsBySource || [];
  const teamWorkload = analytics?.teamWorkload || [];

  return (
    <div className="space-y-6">
      {/* 1. Header & Global Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-gold uppercase tracking-widest block">
            ADMINISTRATIVE CONTROL DESK
          </span>
          <h2 className="text-2xl font-extrabold text-primary tracking-tight mt-0.5">
            Enquiries &amp; Mandates Analytics
          </h2>
          <p className="text-xs sm:text-sm text-charcoal-500 mt-1">
            Simple, real-time overview of leads, properties, and sales rep performance
          </p>
        </div>

        {/* Controls (Top Right) */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Range Filter */}
          <div className="relative flex items-center bg-white border border-surface-border rounded-xl px-3 py-2 shadow-sm">
            <Calendar className="w-4 h-4 text-charcoal-500 mr-2 shrink-0" />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Date Range Filter"
              className="appearance-none bg-transparent pr-6 text-xs font-semibold text-primary focus:outline-none cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="thisWeek">This Week</option>
              <option value="thisMonth">This Month ({formatCurrentMonthLabel()})</option>
              <option value="lastMonth">Last Month ({formatLastMonthLabel()})</option>
              <option value="last30Days">Last 30 Days</option>
              <option value="custom">Custom Range</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-charcoal-500 pointer-events-none absolute right-2.5" />
          </div>

          {/* Custom Date Inputs */}
          {range === 'custom' && (
            <div className="flex items-center gap-2 bg-white border border-surface-border rounded-xl px-3 py-1.5 shadow-sm">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                aria-label="Custom Start Date"
                className="text-xs font-medium text-primary bg-transparent focus:outline-none"
              />
              <span className="text-xs text-charcoal-500">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                aria-label="Custom End Date"
                className="text-xs font-medium text-primary bg-transparent focus:outline-none"
              />
            </div>
          )}

          {/* Source Filter */}
          <div className="relative flex items-center bg-white border border-surface-border rounded-xl px-3 py-2 shadow-sm">
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              aria-label="Source Filter"
              className="appearance-none bg-transparent pr-6 text-xs font-semibold text-primary focus:outline-none cursor-pointer"
            >
              <option value="all">All Sources</option>
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-charcoal-500 pointer-events-none absolute right-2.5" />
          </div>

          {/* Navigation Button: Back to Desk */}
          <button
            onClick={onNavigateToDesk}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container hover:bg-[#e7dfd6] border border-surface-border text-xs font-bold text-primary transition-colors shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-gold-dark" />
            <span>Back to Desk</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 text-xs font-semibold flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={fetchAnalytics}
            className="px-3 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && <AnalyticsSkeleton />}

      {/* Empty State */}
      {!loading && !error && analytics && kpis.totalLeads === 0 && (
        <div className="bg-white rounded-2xl border border-surface-border p-10 text-center shadow-luxury">
          <div className="w-12 h-12 rounded-2xl bg-gold-subtle text-gold flex items-center justify-center mx-auto mb-3">
            <Inbox className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-primary">No leads match the selected filter</h3>
          <p className="text-xs text-charcoal-500 mt-1 max-w-md mx-auto">
            Try expanding your date range or switching back to All Sources to view pipeline activity.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {(range !== 'thisMonth' || source !== 'all') && (
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold text-white text-xs font-bold hover:bg-gold-dark transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
            <button
              onClick={onNavigateToDesk}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-surface-border bg-surface hover:bg-surface-container text-xs font-bold text-primary transition-colors cursor-pointer"
            >
              <span>Go to Enquiries Desk</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Analytics Content */}
      {!loading && !error && analytics && kpis.totalLeads > 0 && (
        <>
          {/* A. Top Row: 4 KPI Scorecards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* 1. Total Leads */}
            <div className="bg-white rounded-2xl border border-surface-border p-5 shadow-luxury flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary">Total Leads</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container text-[11px] font-semibold text-charcoal-600">
                  <ArrowRightCircle className="w-3 h-3 text-charcoal-500" />
                  Incoming Leads
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-extrabold text-primary tracking-tight">
                  {kpis.totalLeads}
                </span>
              </div>
              <div className="mt-2">
                <span
                  className={`text-xs font-semibold ${
                    (kpis.changePercent ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {(kpis.changePercent ?? 0) >= 0 ? `+${kpis.changePercent ?? 0}%` : `${kpis.changePercent}%`}{' '}
                  <span className="text-charcoal-500 font-normal">{kpis.comparisonLabel}</span>
                </span>
              </div>
            </div>

            {/* 2. Need Follow-up */}
            <div className="bg-white rounded-2xl border border-surface-border p-5 shadow-luxury flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary">Need Follow-up</span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                  Action Needed
                </span>
              </div>
              <div className="mt-3">
                <span
                  className={`text-3xl font-extrabold tracking-tight ${
                    kpis.needFollowUp > 0 ? 'text-amber-600' : 'text-primary'
                  }`}
                >
                  {kpis.needFollowUp}
                </span>
              </div>
              <div className="mt-2">
                <span className="text-xs text-charcoal-500">Uncontacted or unassigned</span>
              </div>
            </div>

            {/* 3. Active Deals */}
            <div className="bg-white rounded-2xl border border-surface-border p-5 shadow-luxury flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary">Active Deals</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container text-[11px] font-semibold text-charcoal-600">
                  <Filter className="w-3 h-3 text-charcoal-500" />
                  Pipeline
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-extrabold text-primary tracking-tight">
                  {kpis.activeDeals}
                </span>
              </div>
              <div className="mt-2">
                <span className="text-xs text-charcoal-500">
                  Currently in pipeline (Contacted, Discussion, etc.)
                </span>
              </div>
            </div>

            {/* 4. Closed Deals */}
            <div className="bg-white rounded-2xl border border-surface-border p-5 shadow-luxury flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary">Closed Deals</span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-surface-container text-[11px] font-semibold text-charcoal-600">
                  Lost: {kpis.lostDeals}
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-extrabold text-primary tracking-tight">
                  {kpis.closedDeals}
                </span>
              </div>
              <div className="mt-2">
                <span className="text-xs text-charcoal-500">
                  Completed transactions &amp; dropped leads
                </span>
              </div>
            </div>
          </div>

          {/* B. Middle Row: 3-Column Grid (50% / 25% / 25%) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Card (50%): Where Are Leads Getting Stuck? */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-surface-border p-6 shadow-luxury flex flex-col justify-between">
              <div>
                <h3 className="text-base font-extrabold text-primary tracking-tight">
                  Where Are Leads Getting Stuck?
                </h3>
                <p className="text-xs text-charcoal-500 mt-0.5">Funnel / Stage Breakdown</p>

                <div className="mt-5 space-y-3.5">
                  {stageBreakdown.map((item) => {
                    const widthPct = kpis.totalLeads > 0 ? (item.count / kpis.totalLeads) * 100 : 0;
                    const colorClass = STAGE_COLORS[item.stage]?.bar || 'bg-gray-400';

                    return (
                      <div key={item.stage} className="grid grid-cols-12 items-center gap-3">
                        <span className="col-span-3 sm:col-span-2 text-xs font-semibold text-charcoal-600 text-right truncate">
                          {item.stage}
                        </span>
                        <div className="col-span-7 sm:col-span-8 h-3 bg-surface-container rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="col-span-2 text-xs font-bold text-primary text-right whitespace-nowrap">
                          {item.count} {item.count === 1 ? 'lead' : 'leads'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {bottleneck && (
                <div className="mt-6 pt-4 border-t border-surface-border flex items-center gap-2 text-xs text-charcoal-600">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    <strong className="text-primary">{bottleneck.percentage}%</strong> of leads are stuck at{' '}
                    <strong className="text-primary">&lsquo;{bottleneck.stage}&rsquo;</strong>. Focus on{' '}
                    {bottleneck.nextAction}.
                  </span>
                </div>
              )}
            </div>

            {/* Middle Card (25%): Top Properties by Leads */}
            <div className="lg:col-span-3 bg-white rounded-2xl border border-surface-border p-6 shadow-luxury">
              <h3 className="text-base font-extrabold text-primary tracking-tight">
                Top Properties by Leads
              </h3>

              <div className="mt-5 space-y-4">
                {topProperties.map((prop, idx) => (
                  <div key={prop.name} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                            prop.isOther
                              ? 'bg-surface-container text-charcoal-600'
                              : `${PROPERTY_RANK_COLORS[idx] || 'bg-primary'} text-white`
                          }`}
                        >
                          {prop.rank}
                        </span>
                        <span className="text-xs font-semibold text-primary truncate" title={prop.name}>
                          {prop.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-primary whitespace-nowrap shrink-0">
                        {prop.count} leads ({prop.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 bg-surface-container rounded-full overflow-hidden ml-7">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          PROPERTY_RANK_COLORS[idx] || 'bg-primary'
                        }`}
                        style={{ width: `${prop.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Card (25%): Leads by Source */}
            <div className="lg:col-span-3 bg-white rounded-2xl border border-surface-border p-6 shadow-luxury flex flex-col justify-between">
              <div>
                <h3 className="text-base font-extrabold text-primary tracking-tight">
                  Leads by Source
                </h3>
                <div className="my-5">
                  <SourcePieChart data={leadsBySource} />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-surface-border">
                {leadsBySource.map((item, idx) => (
                  <div key={item.source} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: SOURCE_CHART_PALETTE[idx % SOURCE_CHART_PALETTE.length],
                        }}
                      />
                      <span className="font-semibold text-primary truncate">{item.source}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-primary">{item.count}</span>
                      <span className="text-charcoal-500 w-9 text-right">{item.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* C. Bottom Row (Full Width): Team Workload & Performance Table */}
          <div className="bg-white rounded-2xl border border-surface-border shadow-luxury overflow-hidden">
            <div className="px-6 py-4 border-b border-surface-border">
              <h3 className="text-base font-extrabold text-primary tracking-tight">
                Team Workload &amp; Performance
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-warm/60 text-[11px] font-bold text-charcoal-500 uppercase tracking-wider">
                    <th className="py-3 px-6">Sales Rep</th>
                    <th className="py-3 px-6">Assigned Leads</th>
                    <th className="py-3 px-6">Untouched (New)</th>
                    <th className="py-3 px-6">Progress / Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-xs">
                  {teamWorkload.map((rep) => (
                    <tr
                      key={`${rep.repId || 'unassigned'}-${rep.repName}`}
                      className="hover:bg-surface/60 transition-colors"
                    >
                      <td className="py-3.5 px-6 font-bold text-primary whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span>{rep.repName}</span>
                          {rep.isTopRep && (
                            <Star className="w-3.5 h-3.5 text-gold fill-gold" aria-label="Active Sales Rep" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-6 font-medium text-charcoal-600 whitespace-nowrap">
                        {rep.assignedLeads} {rep.assignedLeads === 1 ? 'lead' : 'leads'}
                      </td>
                      <td className="py-3.5 px-6 font-semibold text-primary whitespace-nowrap">
                        {rep.untouchedNew}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {rep.stages.map((st) => (
                            <span
                              key={st.label}
                              className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                STAGE_COLORS[st.label]?.pill ||
                                'bg-surface-container text-charcoal-600 border-surface-border'
                              }`}
                            >
                              {st.count} {st.label}
                            </span>
                          ))}
                          {rep.isUnassigned && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg border bg-surface-container text-charcoal-600 border-surface-border text-[11px] font-bold">
                              {rep.assignedLeads} Unassigned
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
