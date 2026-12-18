import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { AlertTriangle, ArrowRight, Plus, Printer } from 'lucide-react';
import {
  ORDER_STATUSES,
  SALON_CATEGORIES,
  type OrderStatus,
  type OwnerTab,
  type SaleRecord,
  type SalonSettings,
  type ServiceItem,
} from '../types/salon';
import { formatPKR, getPKTDate, isSamePKTMonth, parsePKTDateMs } from '../utils/formatters';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
);

interface OwnerDashboardProps {
  sales: SaleRecord[];
  services: ServiceItem[];
  settings: SalonSettings;
  onNavigate: (tab: OwnerTab) => void;
  onUpdateStatus: (saleId: string, status: OrderStatus) => void;
  onViewReceipt: (sale: SaleRecord) => void;
}

const CHART_PALETTE = ['#1E1E1E', '#9E825E', '#C4B3A3', '#6E6257', '#DFD5CA'];

export function OwnerDashboard({
  sales,
  services,
  settings,
  onNavigate,
  onUpdateStatus,
  onViewReceipt,
}: OwnerDashboardProps) {
  const [trendMode, setTrendMode] = useState<'daily' | 'monthly'>('daily');
  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const categoryCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendChartRef = useRef<Chart | null>(null);
  const categoryChartRef = useRef<Chart | null>(null);

  const todayPKT = getPKTDate(0);

  const metrics = useMemo(() => {
    let todaySales = 0;
    let todayCount = 0;
    let monthlyRevenue = 0;
    let monthlyCount = 0;
    let totalItemsSold = 0;
    let totalDiscounts = 0;

    for (const s of sales) {
      totalItemsSold += s.quantity;
      totalDiscounts += s.discount;
      if (s.date === todayPKT) {
        todaySales += s.total;
        todayCount += 1;
      }
      if (isSamePKTMonth(s.date, todayPKT)) {
        monthlyRevenue += s.total;
        monthlyCount += 1;
      }
    }

    return {
      todaySales,
      todayCount,
      monthlyRevenue,
      monthlyCount,
      totalItemsSold,
      totalDiscounts,
    };
  }, [sales, todayPKT]);

  const lowStockItems = useMemo(
    () =>
      services
        .filter((item) => item.stock < settings.lowStockThreshold)
        .sort((a, b) => a.stock - b.stock),
    [services, settings.lowStockThreshold]
  );

  // Daily (last 7 days PKT) or Monthly (grouped MM-YYYY) series
  const trendSeries = useMemo(() => {
    if (trendMode === 'daily') {
      const labels: string[] = [];
      const values: number[] = [];
      for (let offset = -6; offset <= 0; offset += 1) {
        const d = getPKTDate(offset);
        const [day, month] = d.split('-');
        labels.push(`${day}/${month}`);
        const totalForDay = sales
          .filter((s) => s.date === d)
          .reduce((sum, s) => sum + s.total, 0);
        values.push(totalForDay);
      }
      return { labels, values };
    }

    const monthMap = new Map<string, { label: string; sortKey: number; value: number }>();
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    for (const s of sales) {
      const parts = s.date.split('-');
      if (parts.length !== 3) continue;
      const m = Number(parts[1]);
      const y = Number(parts[2]);
      const key = `${parts[2]}-${parts[1]}`;
      const existing = monthMap.get(key);
      if (existing) {
        existing.value += s.total;
      } else {
        monthMap.set(key, {
          label: `${monthNames[m - 1] ?? parts[1]} ${String(y).slice(-2)}`,
          sortKey: y * 100 + m,
          value: s.total,
        });
      }
    }
    const sorted = Array.from(monthMap.values()).sort((a, b) => a.sortKey - b.sortKey);
    return {
      labels: sorted.length > 0 ? sorted.map((x) => x.label) : ['Current'],
      values: sorted.length > 0 ? sorted.map((x) => x.value) : [0],
    };
  }, [sales, trendMode]);

  const categoryTotals = useMemo(() => {
    const totals = SALON_CATEGORIES.map((category) => {
      const revenue = sales
        .filter((s) => s.category === category)
        .reduce((sum, s) => sum + s.total, 0);
      return { category, revenue };
    });
    return totals;
  }, [sales]);

  const totalRevenueAll = categoryTotals.reduce((sum, c) => sum + c.revenue, 0);

  // Render Revenue Trend Chart (Chart.js)
  useEffect(() => {
    const canvas = trendCanvasRef.current;
    if (!canvas) return;
    if (trendChartRef.current) {
      trendChartRef.current.destroy();
    }

    trendChartRef.current = new Chart(canvas, {
      type: trendMode === 'daily' ? 'bar' : 'line',
      data: {
        labels: trendSeries.labels,
        datasets: [
          {
            label: 'Revenue (PKR)',
            data: trendSeries.values,
            backgroundColor:
              trendMode === 'daily'
                ? '#1E1E1E'
                : 'rgba(158, 130, 94, 0.16)',
            hoverBackgroundColor: '#9E825E',
            borderColor: '#1E1E1E',
            borderWidth: trendMode === 'daily' ? 0 : 2,
            borderRadius: trendMode === 'daily' ? 6 : 0,
            maxBarThickness: 42,
            fill: trendMode === 'monthly',
            tension: 0.35,
            pointBackgroundColor: '#1E1E1E',
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1E1E1E',
            titleColor: '#FAF9F6',
            bodyColor: '#EFEAE4',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => ` ${formatPKR(Number(ctx.parsed.y ?? 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#6E6257',
              font: { family: 'Inter, sans-serif', size: 12 },
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: '#EFEAE4' },
            border: { display: false },
            ticks: {
              color: '#6E6257',
              font: { family: 'Inter, sans-serif', size: 11 },
              callback: (val) => {
                const n = Number(val);
                if (n >= 1000) return `Rs. ${Math.round(n / 1000)}k`;
                return `Rs. ${n}`;
              },
            },
          },
        },
      },
    });

    return () => {
      if (trendChartRef.current) {
        trendChartRef.current.destroy();
        trendChartRef.current = null;
      }
    };
  }, [trendSeries, trendMode]);

  // Render Category Breakdown Chart (Chart.js)
  useEffect(() => {
    const canvas = categoryCanvasRef.current;
    if (!canvas) return;
    if (categoryChartRef.current) {
      categoryChartRef.current.destroy();
    }

    const hasData = categoryTotals.some((c) => c.revenue > 0);
    categoryChartRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: hasData ? categoryTotals.map((c) => c.category) : ['No Sales'],
        datasets: [
          {
            data: hasData ? categoryTotals.map((c) => c.revenue) : [1],
            backgroundColor: hasData ? CHART_PALETTE : ['#EFEAE4'],
            borderColor: '#FFFFFF',
            borderWidth: 2,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: hasData,
            backgroundColor: '#1E1E1E',
            titleColor: '#FAF9F6',
            bodyColor: '#EFEAE4',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => ` ${formatPKR(Number(ctx.parsed ?? 0))}`,
            },
          },
        },
      },
    });

    return () => {
      if (categoryChartRef.current) {
        categoryChartRef.current.destroy();
        categoryChartRef.current = null;
      }
    };
  }, [categoryTotals]);

  const recentSales = useMemo(
    () =>
      [...sales]
        .sort((a, b) => {
          const d = parsePKTDateMs(b.date) - parsePKTDateMs(a.date);
          if (d !== 0) return d;
          return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
        })
        .slice(0, 6),
    [sales]
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#E6E0D8] pb-5">
        <div>
          <p className="text-xs text-[#8C7A6B] mb-1">
            Owner Executive Overview · {todayPKT} PKT
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1E1E1E]">
            Studio Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('sales-list')}
            className="rounded-lg border border-[#E6E0D8] bg-white px-4 py-2.5 text-sm font-medium text-[#1E1E1E] hover:bg-[#EFEAE4] transition-colors whitespace-nowrap cursor-pointer"
          >
            View Ledger
          </button>
          <button
            type="button"
            onClick={() => onNavigate('add-sale')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E1E1E] px-4 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#35312D] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Log Visit / Sale
          </button>
        </div>
      </div>

      {/* Amber Low-Stock / Low-Slot Alert Banner */}
      {lowStockItems.length > 0 && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Low Stock &amp; Slot Alert ({lowStockItems.length} {lowStockItems.length === 1 ? 'item' : 'items'} below {settings.lowStockThreshold})
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                {lowStockItems
                  .slice(0, 3)
                  .map((i) => `${i.title} (${i.stock} left)`)
                  .join(' · ')}
                {lowStockItems.length > 3 ? ` · +${lowStockItems.length - 3} more` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-lg border border-amber-400 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            Restock / Update Slots
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Top KPI Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E6E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#7D7166]">Today&apos;s Sales</p>
          <p className="mt-3 text-right font-display text-3xl font-semibold text-[#1E1E1E] tabular-nums">
            {formatPKR(metrics.todaySales)}
          </p>
          <p className="mt-2 text-right text-xs text-[#8C7A6B] tabular-nums">
            {metrics.todayCount} {metrics.todayCount === 1 ? 'bill' : 'bills'} logged today
          </p>
        </div>

        <div className="rounded-xl border border-[#E6E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#7D7166]">Monthly Revenue</p>
          <p className="mt-3 text-right font-display text-3xl font-semibold text-[#1E1E1E] tabular-nums">
            {formatPKR(metrics.monthlyRevenue)}
          </p>
          <p className="mt-2 text-right text-xs text-[#8C7A6B] tabular-nums">
            {metrics.monthlyCount} visits this month
          </p>
        </div>

        <div className="rounded-xl border border-[#E6E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#7D7166]">Services &amp; Items Sold</p>
          <p className="mt-3 text-right font-display text-3xl font-semibold text-[#1E1E1E] tabular-nums">
            {metrics.totalItemsSold.toLocaleString('en-PK')}
          </p>
          <p className="mt-2 text-right text-xs text-[#8C7A6B] tabular-nums">
            Across {sales.length} total receipts
          </p>
        </div>

        <div className="rounded-xl border border-[#E6E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#7D7166]">Total Discounts Given</p>
          <p className="mt-3 text-right font-display text-3xl font-semibold text-emerald-800 tabular-nums">
            {formatPKR(metrics.totalDiscounts)}
          </p>
          <p className="mt-2 text-right text-xs text-[#8C7A6B]">
            Auto {Math.round(settings.discountRate * 100)}% over {formatPKR(settings.discountThreshold)}
          </p>
        </div>
      </section>

      {/* Interactive Chart.js Analytics Row */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Revenue Trend Chart */}
        <div className="lg:col-span-8 flex flex-col rounded-xl border border-[#E6E0D8] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
                Revenue Trend
              </h2>
              <p className="text-xs text-[#7D7166]">
                {trendMode === 'daily'
                  ? 'Last 7 days (PKT) in Pakistani Rupees'
                  : 'Monthly cumulative sales in Pakistani Rupees'}
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[#EFEAE4] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTrendMode('daily')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  trendMode === 'daily'
                    ? 'bg-white text-[#1E1E1E] shadow-xs'
                    : 'text-[#6B635C] hover:text-[#1E1E1E]'
                }`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => setTrendMode('monthly')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  trendMode === 'monthly'
                    ? 'bg-white text-[#1E1E1E] shadow-xs'
                    : 'text-[#6B635C] hover:text-[#1E1E1E]'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="relative h-64 sm:h-72 w-full">
            <canvas ref={trendCanvasRef} aria-label="Revenue trend chart" />
          </div>
        </div>

        {/* Top-Performing Categories */}
        <div className="lg:col-span-4 flex flex-col rounded-xl border border-[#E6E0D8] bg-white p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
              Category Performance
            </h2>
            <p className="text-xs text-[#7D7166]">Revenue share across salon pillars</p>
          </div>

          <div className="relative mx-auto h-44 w-44 my-2">
            <canvas ref={categoryCanvasRef} aria-label="Category revenue breakdown chart" />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] text-[#7D7166]">Total</span>
              <span className="text-sm font-semibold text-[#1E1E1E] tabular-nums">
                {formatPKR(totalRevenueAll)}
              </span>
            </div>
          </div>

          <ul className="mt-4 space-y-2.5 border-t border-[#EFEAE4] pt-4">
            {categoryTotals.map((cat, idx) => {
              const pct =
                totalRevenueAll > 0 ? Math.round((cat.revenue / totalRevenueAll) * 100) : 0;
              return (
                <li
                  key={cat.category}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 text-[#5C5752]">
                    <span
                      className="h-2.5 w-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                    />
                    <span className="font-medium text-[#1E1E1E]">{cat.category}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-[#8C7A6B]">{pct}%</span>
                    <span className="font-semibold text-[#1E1E1E] min-w-[78px] text-right">
                      {formatPKR(cat.revenue)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Recent Bookings & Order Status Queue */}
      <section className="rounded-xl border border-[#E6E0D8] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#EFEAE4]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1E1E1E]">
              Recent Visits &amp; Status Queue
            </h2>
            <p className="text-xs text-[#7D7166]">
              Update appointment progress inline or print client receipts
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sales-list')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1E1E] hover:text-[#8C7A6B] transition-colors cursor-pointer"
          >
            All {sales.length} records
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[#EFEAE4] bg-[#FAF9F6] text-xs font-medium text-[#6E6257]">
              <tr>
                <th className="px-5 py-3">Receipt</th>
                <th className="px-4 py-3">Service / Item</th>
                <th className="px-4 py-3">Client · Stylist</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECE5]">
              {recentSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-[#7D7166]">
                    No visits logged yet. Click &ldquo;Log Visit / Sale&rdquo; to record your first sale.
                  </td>
                </tr>
              ) : (
                recentSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#FAF9F6]/70 transition-colors">
                    <td className="px-5 py-3 font-medium text-[#1E1E1E] tabular-nums whitespace-nowrap">
                      {sale.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1E1E1E]">{sale.itemName}</p>
                      <p className="text-xs text-[#8C7A6B]">
                        {sale.category} · Qty {sale.quantity}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[#1E1E1E]">{sale.clientName || 'Walk-in Client'}</p>
                      <p className="text-xs text-[#8C7A6B]">{sale.stylist}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C5752] tabular-nums whitespace-nowrap">
                      {sale.date}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={sale.status}
                        aria-label={`Status for ${sale.id}`}
                        onChange={(e) => onUpdateStatus(sale.id, e.target.value as OrderStatus)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium focus:outline-none cursor-pointer ${
                          sale.status === 'Completed'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : sale.status === 'In-Progress'
                            ? 'border-[#D4C5B9] bg-[#EFEAE4] text-[#1E1E1E]'
                            : sale.status === 'Confirmed'
                            ? 'border-stone-300 bg-stone-100 text-stone-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#1E1E1E] tabular-nums whitespace-nowrap">
                      {formatPKR(sale.total)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(sale)}
                        aria-label={`Print receipt ${sale.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E6E0D8] bg-white px-2.5 py-1 text-xs font-medium text-[#1E1E1E] hover:bg-[#EFEAE4] transition-colors cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
