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
  onSwitchMethod: (method: LoanMethod) => void
}

interface ChartBucket {
  label: string
  subLabel: string
  principal: number
  interest: number
  saved: number
  closingBalance: number
  payableRate: number
}

export function LoanCharts({ input, result, onSwitchMethod }: LoanChartsProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const buckets = useMemo<ChartBucket[]>(() => {
    const rows = result.schedule
    if (rows.length <= 24) {
      return rows.map((r) => ({
        label: `Tháng ${r.month}`,
        subLabel: r.dateLabel,
        principal: r.principalPayment,
        interest: r.interestPayment,
        saved: r.interestSaved,
        closingBalance: r.closingBalance,
        payableRate: r.payableRate,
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
        closingBalance: last.closingBalance,
        payableRate: chunk.reduce((s, r) => s + r.payableRate, 0) / chunk.length,
      })
    }
    return yearly
  }, [result.schedule])

  const maxBar = useMemo(
    () => Math.max(1, ...buckets.map((b) => b.principal + b.interest)),
    [buckets],
  )
  const maxBalance = Math.max(1, input.principal)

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

  return (
    <div className="shrink-0 space-y-3">
      {/* Interactive SVG Breakdown & Balance Curve */}
      <div className="rounded-2xl border border-slate-900/8 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Diễn biến Gốc · Lãi &amp; Dư nợ còn lại
            </h3>
            <p className="text-xs text-slate-500">
              {result.schedule.length <= 24
                ? 'Chi tiết từng tháng — di chuột hoặc chạm vào cột để xem số liệu'
                : 'Tổng hợp theo từng năm — di chuột hoặc chạm vào cột để xem số liệu'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" />
              Tiền gốc
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Tiền lãi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-teal-700" />
              Dư nợ cuối kỳ
            </span>
          </div>
        </div>

        {/* Live hovered bucket readout */}
        <div className="mt-3 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs tabular-nums">
          {activeBucket ? (
            <>
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <span>{activeBucket.label}</span>
                <span className="font-normal text-slate-500">({activeBucket.subLabel})</span>
                <span className="rounded-md bg-teal-100 px-1.5 py-0.5 font-mono text-[11px] text-teal-800">
                  {formatRate(activeBucket.payableRate)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                <span className="text-sky-800">Gốc: {formatVND(activeBucket.principal)}</span>
                <span className="text-amber-800">Lãi: {formatVND(activeBucket.interest)}</span>
                <span className="font-semibold text-teal-800">
                  Dư nợ: {formatVND(activeBucket.closingBalance)}
                </span>
              </div>
            </>
          ) : (
            <span className="text-slate-500">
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
            {/* Subtle horizontal reference lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padTop + chartH * (1 - t)
              return (
                <line
                  key={t}
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#0f172a"
                  strokeOpacity={t === 0 ? 0.14 : 0.06}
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
                    fill={isActive ? '#0f766e' : 'transparent'}
                    fillOpacity={isActive ? 0.06 : 0}
                    rx={4}
                  />
                  {/* Principal bar */}
                  <rect
                    x={x}
                    y={yPrincipal}
                    width={barW}
                    height={Math.max(0, principalH)}
                    fill={isActive ? '#0369a1' : '#0284c7'}
                    fillOpacity={isActive ? 1 : 0.85}
                    rx={2}
                  />
                  {/* Interest bar */}
                  <rect
                    x={x}
                    y={yInterest}
                    width={barW}
                    height={Math.max(0, interestH)}
                    fill={isActive ? '#d97706' : '#f59e0b'}
                    fillOpacity={isActive ? 1 : 0.88}
                    rx={2}
                  />
                  {showTick && (
                    <text
                      x={cx}
                      y={svgHeight - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748b"
                      fontWeight={isActive ? 700 : 500}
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
                stroke="#0f766e"
                strokeWidth="2.5"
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
                r={5}
                fill="#ffffff"
                stroke="#0f766e"
                strokeWidth={2.5}
                className="pointer-events-none"
              />
            )}
          </svg>
        </div>
      </div>

      {/* Method comparison card: Reducing balance vs Original principal */}
      <div className="rounded-2xl border border-slate-900/8 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              So sánh Dư nợ giảm dần vs Dư nợ gốc
            </h3>
            <p className="text-xs text-slate-500">
              Cùng khoản vay {formatVNDCompact(input.principal)} trong {input.termMonths} tháng ở mức{' '}
              {formatRate(input.payableRate)}/năm
            </p>
          </div>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-slate-900 text-white"
            onClick={() => onSwitchMethod(comparison.otherMethod)}
          >
            Chuyển sang {comparison.otherMethod === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'}
          </GlassButton>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Current method */}
          <div className="rounded-xl border border-teal-700/25 bg-teal-50/50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-teal-900">
                {input.method === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'}
              </span>
              <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                Đang chọn
              </span>
            </div>
            <p className="mt-2 font-mono text-lg font-bold tabular-nums text-slate-950">
              {formatVND(result.totalInterest)}
            </p>
            <p className="text-[11px] text-slate-500">Tổng tiền lãi phải trả</p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-teal-950/10">
              <div
                className="h-full rounded-full bg-teal-700"
                style={{ width: `${Math.max(4, (result.totalInterest / maxCompInterest) * 100)}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] tabular-nums text-slate-600">
              <span>Kỳ đầu: {formatVNDCompact(result.firstMonthPayment)}</span>
              <span>Tổng: {formatVNDCompact(result.totalPayable)}</span>
            </div>
          </div>

          {/* Alternative method */}
          <div className="rounded-xl border border-slate-900/8 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                {comparison.otherMethod === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'}
              </span>
              <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                So sánh
              </span>
            </div>
            <p className="mt-2 font-mono text-lg font-bold tabular-nums text-slate-900">
              {formatVND(comparison.otherTotalInterest)}
            </p>
            <p className="text-[11px] text-slate-500">Tổng tiền lãi phải trả</p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-900/10">
              <div
                className="h-full rounded-full bg-amber-500"
                style={{
                  width: `${Math.max(4, (comparison.otherTotalInterest / maxCompInterest) * 100)}%`,
                }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] tabular-nums text-slate-600">
              <span>Kỳ đầu: {formatVNDCompact(comparison.otherFirstMonthPayment)}</span>
              <span>Tổng: {formatVNDCompact(comparison.otherTotalPayable)}</span>
            </div>
          </div>
        </div>

        {Math.abs(comparison.interestDifference) >= 1 && (
          <p
            className={`mt-3 rounded-xl px-3 py-2 text-xs font-medium tabular-nums ${
              isCurrentCheaper
                ? 'bg-emerald-50 text-emerald-900'
                : 'bg-amber-50 text-amber-900'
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
