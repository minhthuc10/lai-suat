import { useMemo, useState } from 'react'

import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import {
  formatRate,
  formatVND,
  type LoanCalculationResult,
  type MonthlyScheduleRow,
} from '@/lib/loan-calculator'

interface ScheduleTableProps {
  result: LoanCalculationResult
}

type GroupMode = 'monthly' | 'yearly'

interface YearlySummaryRow {
  yearIndex: number
  label: string
  periodRange: string
  openingBalance: number
  disbursedInPeriod: number
  avgFixedRate: number
  avgPreferentialRate: number
  avgPayableRate: number
  principalPayment: number
  interestPayment: number
  interestSaved: number
  totalPayment: number
  closingBalance: number
  hasPreferential: boolean
  hasFloating: boolean
}

function buildYearlyRows(schedule: MonthlyScheduleRow[]): YearlySummaryRow[] {
  const rows: YearlySummaryRow[] = []
  for (let i = 0; i < schedule.length; i += 12) {
    const chunk = schedule.slice(i, i + 12)
    const first = chunk[0]
    const last = chunk[chunk.length - 1]
    const n = chunk.length
    rows.push({
      yearIndex: Math.floor(i / 12) + 1,
      label: `Năm ${Math.floor(i / 12) + 1}`,
      periodRange: `${first.dateLabel} – ${last.dateLabel}`,
      openingBalance: first.openingBalance,
      disbursedInPeriod: chunk.reduce((s, r) => s + r.disbursedInPeriod, 0),
      avgFixedRate: chunk.reduce((s, r) => s + r.fixedRate, 0) / n,
      avgPreferentialRate: chunk.reduce((s, r) => s + r.preferentialRate, 0) / n,
      avgPayableRate: chunk.reduce((s, r) => s + r.payableRate, 0) / n,
      principalPayment: chunk.reduce((s, r) => s + r.principalPayment, 0),
      interestPayment: chunk.reduce((s, r) => s + r.interestPayment, 0),
      interestSaved: chunk.reduce((s, r) => s + r.interestSaved, 0),
      totalPayment: chunk.reduce((s, r) => s + r.totalPayment, 0),
      closingBalance: last.closingBalance,
      hasPreferential: chunk.some((r) => r.isPreferential),
      hasFloating: chunk.some((r) => r.isFloating),
    })
  }
  return rows
}

export function ScheduleTable({ result }: ScheduleTableProps) {
  const [groupMode, setGroupMode] = useState<GroupMode>('monthly')

  const yearlyRows = useMemo(() => buildYearlyRows(result.schedule), [result.schedule])
  const hasAdditionalDisbursements = result.additionalDisbursementTotal > 0

  return (
    <div className="flex min-h-[360px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-300/80 bg-white shadow-xs dark:border-slate-700/80 dark:bg-[#0e1b28]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-700/80">
        <div>
          <h3 className="text-sm font-bold text-slate-950 dark:text-white">Lịch trả nợ chi tiết</h3>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Giải ngân đợt 1: {result.firstPeriod.disbursementDateLabel} · Kỳ 1 đến hạn {result.firstPeriod.dueDateLabel} ({result.firstPeriod.days} ngày)
            {hasAdditionalDisbursements && (
              <span className="ml-1.5 font-semibold text-teal-800 dark:text-teal-300">
                · {result.totalDisbursementCount} đợt giải ngân
              </span>
            )}
            {result.floatingStartMonth !== null && (
              <span className="ml-1.5 font-semibold text-amber-800 dark:text-amber-300">
                · Thả nổi từ kỳ {result.floatingStartMonth}
              </span>
            )}
          </p>
        </div>
        <GlassTabs
          aria-label="Chế độ xem bảng lịch trả nợ"
          size="sm"
          value={groupMode}
          onValueChange={(v) => setGroupMode(v as GroupMode)}
          options={[
            { value: 'monthly', label: `Từng tháng (${result.schedule.length})` },
            { value: 'yearly', label: `Theo năm (${yearlyRows.length})` },
          ]}
        />
      </div>

      <div className="panel-scroll relative min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-right text-xs whitespace-nowrap tabular-nums">
          <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-bold text-slate-800 dark:bg-[#152638] dark:text-slate-100">
            <tr className="border-b border-slate-300 dark:border-slate-700">
              <th className="sticky left-0 z-20 bg-slate-100 px-3 py-2.5 text-left dark:bg-[#152638]">
                {groupMode === 'monthly' ? 'Kỳ / Ngày trả' : 'Năm'}
              </th>
              {groupMode === 'monthly' && <th className="px-2 py-2.5 text-slate-700 dark:text-slate-300">Số ngày</th>}
              <th className="px-2.5 py-2.5">Dư nợ đầu kỳ</th>
              {hasAdditionalDisbursements && (
                <th className="px-2.5 py-2.5 text-teal-900 dark:text-teal-300">Giải ngân thêm</th>
              )}
              <th className="px-2 py-2.5 text-slate-800 dark:text-slate-200">
                {result.floatingStartMonth !== null ? 'LS gốc / TN' : 'LS cố định'}
              </th>
              <th className="px-2 py-2.5 text-emerald-800 dark:text-emerald-300">LS ưu đãi</th>
              <th className="px-2 py-2.5 text-teal-900 dark:text-teal-300">LS phải trả</th>
              <th className="px-2.5 py-2.5 text-sky-900 dark:text-sky-300">Tiền gốc</th>
              <th className="px-2.5 py-2.5 text-amber-900 dark:text-amber-300">Tiền lãi</th>
              <th className="px-2.5 py-2.5 font-extrabold text-slate-950 dark:text-white">Tổng phải trả</th>
              <th className="px-3 py-2.5">Dư nợ cuối kỳ</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200 font-mono text-[11.5px] dark:divide-slate-800">
            {groupMode === 'monthly'
              ? result.schedule.map((row, idx) => {
                  const hasNewTranche = row.disbursedInPeriod > 0
                  const stripeBg = hasNewTranche
                    ? 'bg-emerald-50/85 dark:bg-emerald-950/35'
                    : row.isFloatingStart
                      ? 'bg-amber-50/85 dark:bg-amber-950/35'
                      : row.isProratedFirstPeriod
                        ? 'bg-teal-50/75 dark:bg-teal-950/35'
                        : idx % 2 === 1
                          ? 'bg-slate-50/90 dark:bg-[#122232]'
                          : 'bg-white dark:bg-[#0e1b28]'
                  return (
                    <tr
                      key={row.month}
                      className={`${stripeBg} transition-colors hover:bg-teal-50/90 dark:hover:bg-teal-950/60`}
                    >
                      <td
                        className={`sticky left-0 ${stripeBg} px-3 py-2 text-left font-sans font-semibold text-slate-900 dark:text-slate-100`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex min-w-6 items-center justify-center rounded-md px-1 py-0.5 font-mono text-[10.5px] font-bold ${
                              hasNewTranche
                                ? 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-slate-950'
                                : row.isFloatingStart
                                  ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950'
                                  : row.isProratedFirstPeriod
                                    ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                                    : 'bg-slate-200/90 text-slate-800 dark:bg-slate-700/80 dark:text-slate-100'
                            }`}
                          >
                            {row.month}
                          </span>
                          <span className="font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200">
                            {row.dueDateLabel}
                          </span>
                          {hasNewTranche && (
                            <span
                              title={row.tranchesInPeriod
                                .map((t) => `${t.label}: ${t.dateLabel} (${t.interestDays} ngày lãi)`)
                                .join(' · ')}
                              className="rounded bg-emerald-700/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-400/20 dark:text-emerald-200"
                            >
                              {row.tranchesInPeriod.map((t) => t.label).join(', ')}
                            </span>
                          )}
                          {row.isFloatingStart && (
                            <span
                              title={
                                row.isSplitRatePeriod
                                  ? `Tách theo ngày: ${row.rateSegments
                                      .map((s) => `${s.days}d × ${formatRate(s.payableRate)}`)
                                      .join(' + ')}`
                                  : 'Bắt đầu áp dụng lãi suất thả nổi'
                              }
                              className="rounded bg-amber-600/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-400/20 dark:text-amber-200"
                            >
                              Thả nổi
                            </span>
                          )}
                          {row.isSplitRatePeriod && !row.isFloatingStart && (
                            <span
                              title={`Tách theo ngày: ${row.rateSegments
                                .map((s) => `${s.days}d × ${formatRate(s.payableRate)}`)
                                .join(' + ')}`}
                              className="rounded bg-sky-600/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-400/20 dark:text-sky-200"
                            >
                              Tách ngày
                            </span>
                          )}
                          {row.isPreferential && !hasNewTranche && !row.isFloatingStart && !row.isSplitRatePeriod && (
                            <span
                              title="Đang áp dụng lãi suất ưu đãi"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"
                            />
                          )}
                        </div>
                      </td>
                      <td
                        className={`px-2 py-2 ${
                          row.isProratedFirstPeriod
                            ? 'font-bold text-teal-900 dark:text-teal-300'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                        title={`Từ ${row.periodStartLabel} đến ${row.dueDateLabel}`}
                      >
                        {row.daysInPeriod}d
                      </td>
                      <td className="px-2.5 py-2 text-slate-800 dark:text-slate-200">
                        {formatVND(row.openingBalance)}
                      </td>
                      {hasAdditionalDisbursements && (
                        <td
                          className={`px-2.5 py-2 ${
                            hasNewTranche
                              ? 'font-bold text-emerald-800 dark:text-emerald-300'
                              : 'text-slate-400 dark:text-slate-600'
                          }`}
                          title={
                            hasNewTranche
                              ? row.tranchesInPeriod
                                  .map((t) => `${t.label} (${t.dateLabel}): ${t.interestDays} ngày lãi`)
                                  .join(' | ')
                              : undefined
                          }
                        >
                          {hasNewTranche ? `+${formatVND(row.disbursedInPeriod)}` : '—'}
                        </td>
                      )}
                      <td
                        className={`px-2 py-2 ${
                          row.isFloating
                            ? 'font-semibold text-amber-800 dark:text-amber-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                        title={
                          row.isSplitRatePeriod
                            ? row.rateSegments.map((s) => `${s.days}d × ${formatRate(s.baseRate)}`).join(' + ')
                            : undefined
                        }
                      >
                        {formatRate(row.fixedRate)}
                      </td>
                      <td className="px-2 py-2 font-semibold text-emerald-800 dark:text-emerald-300">
                        {row.preferentialRate > 0 ? `−${formatRate(row.preferentialRate)}` : '0%'}
                      </td>
                      <td
                        className={`px-2 py-2 font-bold ${
                          row.isFloating
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-teal-900 dark:text-teal-300'
                        }`}
                        title={
                          row.isSplitRatePeriod
                            ? row.rateSegments.map((s) => `${s.days}d × ${formatRate(s.payableRate)}`).join(' + ')
                            : undefined
                        }
                      >
                        {formatRate(row.payableRate)}
                      </td>
                      <td className="px-2.5 py-2 font-medium text-sky-900 dark:text-sky-300">
                        {formatVND(row.principalPayment)}
                      </td>
                      <td className="px-2.5 py-2 font-medium text-amber-900 dark:text-amber-300">
                        {formatVND(row.interestPayment)}
                      </td>
                      <td className="px-2.5 py-2 font-bold text-slate-950 dark:text-white">
                        {formatVND(row.totalPayment)}
                      </td>
                      <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                        {formatVND(row.closingBalance)}
                      </td>
                    </tr>
                  )
                })
              : yearlyRows.map((row, idx) => {
                  const hasNewTranche = row.disbursedInPeriod > 0
                  const stripeBg =
                    idx % 2 === 1
                      ? 'bg-slate-50/90 dark:bg-[#122232]'
                      : 'bg-white dark:bg-[#0e1b28]'
                  return (
                    <tr
                      key={row.yearIndex}
                      className={`${stripeBg} transition-colors hover:bg-teal-50/90 dark:hover:bg-teal-950/60`}
                    >
                      <td
                        className={`sticky left-0 ${stripeBg} px-3 py-2 text-left font-sans font-semibold text-slate-900 dark:text-slate-100`}
                      >
                        <div className="flex flex-col">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-950 dark:text-white">
                            {row.label}
                            {row.hasFloating && (
                              <span className="rounded bg-amber-600/15 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-900 dark:bg-amber-400/20 dark:text-amber-200">
                                Thả nổi
                              </span>
                            )}
                            {row.hasPreferential && !row.hasFloating && (
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                            )}
                          </span>
                          <span className="text-[10.5px] font-medium text-slate-600 dark:text-slate-300">
                            {row.periodRange}
                          </span>
                        </div>
                      </td>
                      <td className="px-2.5 py-2 text-slate-800 dark:text-slate-200">
                        {formatVND(row.openingBalance)}
                      </td>
                      {hasAdditionalDisbursements && (
                        <td
                          className={`px-2.5 py-2 ${
                            hasNewTranche
                              ? 'font-bold text-emerald-800 dark:text-emerald-300'
                              : 'text-slate-400 dark:text-slate-600'
                          }`}
                        >
                          {hasNewTranche ? `+${formatVND(row.disbursedInPeriod)}` : '—'}
                        </td>
                      )}
                      <td
                        className={`px-2 py-2 ${
                          row.hasFloating
                            ? 'font-semibold text-amber-800 dark:text-amber-300'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {formatRate(row.avgFixedRate)}
                      </td>
                      <td className="px-2 py-2 font-semibold text-emerald-800 dark:text-emerald-300">
                        {row.avgPreferentialRate > 0 ? `−${formatRate(row.avgPreferentialRate)}` : '0%'}
                      </td>
                      <td
                        className={`px-2 py-2 font-bold ${
                          row.hasFloating
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-teal-900 dark:text-teal-300'
                        }`}
                      >
                        {formatRate(row.avgPayableRate)}
                      </td>
                      <td className="px-2.5 py-2 font-medium text-sky-900 dark:text-sky-300">
                        {formatVND(row.principalPayment)}
                      </td>
                      <td className="px-2.5 py-2 font-medium text-amber-900 dark:text-amber-300">
                        {formatVND(row.interestPayment)}
                      </td>
                      <td className="px-2.5 py-2 font-bold text-slate-950 dark:text-white">
                        {formatVND(row.totalPayment)}
                      </td>
                      <td className="px-3 py-2 text-slate-800 dark:text-slate-200">
                        {formatVND(row.closingBalance)}
                      </td>
                    </tr>
                  )
                })}
          </tbody>

          <tfoot className="sticky bottom-0 z-10 border-t-2 border-slate-300 bg-slate-100 font-mono text-[11.5px] font-bold text-slate-950 dark:border-slate-600 dark:bg-[#152638] dark:text-white">
            <tr>
              <td className="sticky left-0 bg-slate-100 px-3 py-2.5 text-left font-sans font-extrabold dark:bg-[#152638]">
                Tổng cộng
              </td>
              {groupMode === 'monthly' && (
                <td className="px-2 py-2.5 text-slate-500 dark:text-slate-400">—</td>
              )}
              <td className="px-2.5 py-2.5 text-slate-500 dark:text-slate-400">—</td>
              {hasAdditionalDisbursements && (
                <td className="px-2.5 py-2.5 text-emerald-800 dark:text-emerald-300">
                  +{formatVND(result.additionalDisbursementTotal)}
                </td>
              )}
              <td className="px-2 py-2.5 text-slate-500 dark:text-slate-400">—</td>
              <td className="px-2 py-2.5 text-emerald-800 dark:text-emerald-300">
                {result.totalInterestSaved > 0 ? `−${formatVND(result.totalInterestSaved)}` : '—'}
              </td>
              <td className="px-2 py-2.5 text-slate-500 dark:text-slate-400">—</td>
              <td className="px-2.5 py-2.5 text-sky-900 dark:text-sky-300">
                {formatVND(result.totalPrincipal)}
              </td>
              <td className="px-2.5 py-2.5 text-amber-900 dark:text-amber-300">
                {formatVND(result.totalInterest)}
              </td>
              <td className="px-2.5 py-2.5 font-extrabold text-teal-900 dark:text-teal-300">
                {formatVND(result.totalPayable)}
              </td>
              <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">0 ₫</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
