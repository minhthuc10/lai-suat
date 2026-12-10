import { useMemo, useState } from 'react'

import { GlassButton } from '@/components/liquid-glass/glass-button'
import {
  formatRate,
  formatVND,
  formatVNDCompact,
  type LoanCalculationResult,
  type LoanInput,
  type LoanMethod,
} from '@/lib/loan-calculator'

interface LoanChartsProps {
  input: LoanInput
  result: LoanCalculationResult
  isDark: boolean
  isLocked?: boolean
  onSwitchMethod: (method: LoanMethod) => void
}

interface ChartBucket {
  label: string
  subLabel: string
  principal: number
  interest: number
  saved: number
  disbursed: number
  closingBalance: number
  payableRate: number
  hasFloating: boolean
}

export function LoanCharts({ input, result, isDark, isLocked = false, onSwitchMethod }: LoanChartsProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const buckets = useMemo<ChartBucket[]>(() => {
    const rows = result.schedule
    if (rows.length <= 24) {
      return rows.map((r) => ({
        label: `Tháng ${r.month}`,
        subLabel: r.dueDateLabel,
        principal: r.principalPayment,
        interest: r.interestPayment,
        saved: r.interestSaved,
        disbursed: r.disbursedInPeriod,
        closingBalance: r.closingBalance,
        payableRate: r.payableRate,
        hasFloating: r.isFloating,
      }))
    }
    const yearly: ChartBucket[] = []
    for (let i = 0; i < rows.length; i += 12) {
      const chunk = rows.slice(i, i + 12)
      const first = chunk[0]
      const last = chunk[chunk.length - 1]
      yearly.push({
        label: `Năm ${Math.floor(i / 12) + 1}`,
        subLabel: `${first.dateLabel} – ${last.dateLabel}`,
        principal: chunk.reduce((s, r) => s + r.principalPayment, 0),
        interest: chunk.reduce((s, r) => s + r.interestPayment, 0),
        saved: chunk.reduce((s, r) => s + r.interestSaved, 0),
        disbursed: chunk.reduce((s, r) => s + r.disbursedInPeriod, 0),
        closingBalance: last.closingBalance,
        payableRate: chunk.reduce((s, r) => s + r.payableRate, 0) / chunk.length,
        hasFloating: chunk.some((r) => r.isFloating),
      })
    }
    return yearly
  }, [result.schedule])

  const maxBar = useMemo(
    () => Math.max(1, ...buckets.map((b) => b.principal + b.interest)),
    [buckets],
  )
  const maxBalance = Math.max(1, result.maxBalance, ...buckets.map((b) => b.closingBalance))

  const svgWidth = 760
  const svgHeight = 250
  const padLeft = 14
  const padRight = 14
  const padTop = 20
  const padBottom = 34
  const chartW = svgWidth - padLeft - padRight
  const chartH = svgHeight - padTop - padBottom

  const stepW = chartW / Math.max(1, buckets.length)
  const barW = Math.max(6, Math.min(34, stepW * 0.62))

  const balancePoints = buckets
    .map((b, idx) => {
      const x = padLeft + idx * stepW + stepW / 2
      const y = padTop + chartH - (b.closingBalance / maxBalance) * chartH
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  const activeBucket = activeIndex !== null ? buckets[activeIndex] ?? null : null

  const { comparison } = result
  const isCurrentCheaper = comparison.interestDifference >= 0
  const maxCompInterest = Math.max(1, result.totalInterest, comparison.otherTotalInterest)

  const gridStroke = isDark ? '#94a3b8' : '#0f172a'
  const tickFill = isDark ? '#cbd5e1' : '#334155'
  const balanceStroke = isDark ? '#2dd4bf' : '#0f766e'
  const principalColor = isDark ? '#38bdf8' : '#0284c7'
  const principalActiveColor = isDark ? '#7dd3fc' : '#0369a1'
  const interestColor = isDark ? '#f59e0b' : '#d97706'
  const interestActiveColor = isDark ? '#fbbf24' : '#b45309'

  return (
    <div className="shrink-0 space-y-3">
      {/* Interactive SVG Breakdown & Balance Curve */}
      <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-xs dark:border-slate-700/80 dark:bg-[#0e1b28]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              Diễn biến Gốc · Lãi &amp; Dư nợ còn lại
            </h3>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {result.schedule.length <= 24
                ? 'Chi tiết từng tháng — di chuột hoặc chạm vào cột để xem số liệu'
                : 'Tổng hợp theo từng năm — di chuột hoặc chạm vào cột để xem số liệu'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-600 dark:bg-sky-400" />
              Tiền gốc
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-600 dark:bg-amber-400" />
              Tiền lãi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-teal-700 dark:bg-teal-400" />
              Dư nợ cuối kỳ
            </span>
          </div>
        </div>

        {/* Live hovered bucket readout */}
        <div className="mt-3 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-100/90 px-3 py-2 text-xs tabular-nums dark:border-slate-700/80 dark:bg-[#142436]">
          {activeBucket ? (
            <>
              <div className="flex items-center gap-2 font-bold text-slate-950 dark:text-white">
                <span>{activeBucket.label}</span>
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  ({activeBucket.subLabel})
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                    activeBucket.hasFloating
                      ? 'bg-amber-600/15 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200'
                      : 'bg-teal-700/15 text-teal-900 dark:bg-teal-400/20 dark:text-teal-200'
                  }`}
                >
                  {formatRate(activeBucket.payableRate)}
                  {activeBucket.hasFloating ? ' · Thả nổi' : ''}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold">
                {activeBucket.disbursed > 0 && (
                  <span className="text-emerald-800 dark:text-emerald-300">
                    Giải ngân: +{formatVND(activeBucket.disbursed)}
                  </span>
                )}
                <span className="text-sky-900 dark:text-sky-300">
                  Gốc: {formatVND(activeBucket.principal)}
                </span>
                <span className="text-amber-900 dark:text-amber-300">
                  Lãi: {formatVND(activeBucket.interest)}
                </span>
                <span className="font-bold text-teal-900 dark:text-teal-300">
                  Dư nợ: {formatVND(activeBucket.closingBalance)}
                </span>
              </div>
            </>
          ) : (
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Di chuột hoặc chạm vào từng cột bên dưới để xem chi tiết gốc, lãi và dư nợ còn lại.
            </span>
          )}
        </div>

        <div className="mt-3 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="h-auto w-full min-w-[460px] select-none"
            role="img"
            aria-label="Biểu đồ tiền gốc, tiền lãi và đường dư nợ còn lại"
            onMouseLeave={() => setActiveIndex(null)}
          >
            {/* Reference lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padTop + chartH * (1 - t)
              return (
                <line
                  key={t}
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke={gridStroke}
                  strokeOpacity={t === 0 ? 0.28 : 0.12}
                  strokeDasharray={t === 0 ? undefined : '3 4'}
                />
              )
            })}

            {/* Stacked bars: Principal (bottom) + Interest (top) */}
            {buckets.map((b, idx) => {
              const cx = padLeft + idx * stepW + stepW / 2
              const x = cx - barW / 2
              const principalH = (b.principal / maxBar) * chartH
              const interestH = (b.interest / maxBar) * chartH
              const yPrincipal = padTop + chartH - principalH
              const yInterest = yPrincipal - interestH
              const isActive = activeIndex === idx
              const showTick =
                buckets.length <= 12 ||
                idx === 0 ||
                idx === buckets.length - 1 ||
                idx % Math.ceil(buckets.length / 8) === 0

              return (
                <g
                  key={b.label}
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                >
                  {/* Full-column hover hit zone */}
                  <rect
                    x={padLeft + idx * stepW}
                    y={padTop}
                    width={stepW}
                    height={chartH}
                    fill={balanceStroke}
                    fillOpacity={isActive ? 0.12 : 0}
                    rx={4}
                  />
                  {/* Principal bar */}
                  <rect
                    x={x}
                    y={yPrincipal}
                    width={barW}
                    height={Math.max(0, principalH)}
                    fill={isActive ? principalActiveColor : principalColor}
                    fillOpacity={isActive ? 1 : 0.9}
                    rx={2}
                  />
                  {/* Interest bar */}
                  <rect
                    x={x}
                    y={yInterest}
                    width={barW}
                    height={Math.max(0, interestH)}
                    fill={isActive ? interestActiveColor : interestColor}
                    fillOpacity={isActive ? 1 : 0.92}
                    rx={2}
                  />
                  {showTick && (
                    <text
                      x={cx}
                      y={svgHeight - 10}
                      textAnchor="middle"
                      fontSize="10.5"
                      fill={tickFill}
                      fontWeight={isActive ? 700 : 600}
                    >
                      {result.schedule.length <= 24 ? `T${idx + 1}` : `Năm ${idx + 1}`}
                    </text>
                  )}
                </g>
              )
            })}

            {/* Remaining balance curve */}
            {buckets.length > 1 && (
              <polyline
                fill="none"
                stroke={balanceStroke}
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={balancePoints}
                className="pointer-events-none"
              />
            )}

            {/* Balance dot on active column */}
            {activeIndex !== null && buckets[activeIndex] && (
              <circle
                cx={padLeft + activeIndex * stepW + stepW / 2}
                cy={padTop + chartH - (buckets[activeIndex].closingBalance / maxBalance) * chartH}
                r={5.5}
                fill={isDark ? '#0e1b28' : '#ffffff'}
                stroke={balanceStroke}
                strokeWidth={2.75}
                className="pointer-events-none"
              />
            )}
          </svg>
        </div>
      </div>

      {/* Method comparison card: Reducing balance vs Original principal */}
      <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-xs dark:border-slate-700/80 dark:bg-[#0e1b28]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              So sánh Dư nợ giảm dần vs Dư nợ gốc
            </h3>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Cùng tổng giải ngân {formatVNDCompact(result.totalPrincipal)} trong {input.termMonths} tháng ở mức{' '}
              {formatRate(input.payableRate)}/năm
            </p>
          </div>
          <GlassButton
            size="sm"
            material="tinted"
            disabled={isLocked}
            className="bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950"
            onClick={() => onSwitchMethod(comparison.otherMethod)}
          >
            Chuyển sang {comparison.otherMethod === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'}
          </GlassButton>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Current method */}
          <div className="rounded-xl border border-teal-600/40 bg-teal-50/75 p-3.5 dark:border-teal-400/40 dark:bg-teal-950/50">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-teal-950 dark:text-teal-200">
                {input.method === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'}
              </span>
              <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-teal-400 dark:text-slate-950">
                Đang chọn
              </span>
            </div>
            <p className="mt-2 font-mono text-lg font-bold tabular-nums text-slate-950 dark:text-white">
              {formatVND(result.totalInterest)}
            </p>
            <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
              Tổng tiền lãi phải trả
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-teal-950/15 dark:bg-white/15">
              <div
                className="h-full rounded-full bg-teal-700 dark:bg-teal-400"
                style={{ width: `${Math.max(4, (result.totalInterest / maxCompInterest) * 100)}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              <span>Kỳ đầu: {formatVNDCompact(result.firstMonthPayment)}</span>
              <span>Tổng: {formatVNDCompact(result.totalPayable)}</span>
            </div>
          </div>

          {/* Alternative method */}
          <div className="rounded-xl border border-slate-300/80 bg-slate-100/85 p-3.5 dark:border-slate-700 dark:bg-[#142436]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                {comparison.otherMethod === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'}
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                So sánh
              </span>
            </div>
            <p className="mt-2 font-mono text-lg font-bold tabular-nums text-slate-950 dark:text-white">
              {formatVND(comparison.otherTotalInterest)}
            </p>
            <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
              Tổng tiền lãi phải trả
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-900/15 dark:bg-white/15">
              <div
                className="h-full rounded-full bg-amber-600 dark:bg-amber-400"
                style={{
                  width: `${Math.max(4, (comparison.otherTotalInterest / maxCompInterest) * 100)}%`,
                }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              <span>Kỳ đầu: {formatVNDCompact(comparison.otherFirstMonthPayment)}</span>
              <span>Tổng: {formatVNDCompact(comparison.otherTotalPayable)}</span>
            </div>
          </div>
        </div>

        {Math.abs(comparison.interestDifference) >= 1 && (
          <p
            className={`mt-3 rounded-xl border px-3 py-2 text-xs font-semibold tabular-nums ${
              isCurrentCheaper
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/60 dark:text-amber-200'
            }`}
          >
            {isCurrentCheaper
              ? `Cách tính hiện tại giúp bạn tiết kiệm ${formatVND(comparison.interestDifference)} tiền lãi so với ${
                  comparison.otherMethod === 'flat' ? 'dư nợ gốc' : 'dư nợ giảm dần'
                }.`
              : `Chuyển sang ${
                  comparison.otherMethod === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'
                } sẽ giảm được ${formatVND(Math.abs(comparison.interestDifference))} tiền lãi.`}
          </p>
        )}
      </div>
    </div>
  )
}
