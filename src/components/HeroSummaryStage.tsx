import { GlassCard } from '@/components/liquid-glass/glass-card'
import {
  formatRate,
  formatVND,
  formatVNDCompact,
  type LoanCalculationResult,
  type LoanInput,
} from '@/lib/loan-calculator'

interface HeroSummaryStageProps {
  input: LoanInput
  result: LoanCalculationResult
  isDark: boolean
}

export function HeroSummaryStage({ input, result, isDark }: HeroSummaryStageProps) {
  const isReducing = input.method === 'reducing'
  const isConstantMonthly = !isReducing || (input.reducingVariant === 'emi' && input.preferentialAllTerm)
  const principalRatio = result.totalPayable > 0 ? (result.totalPrincipal / result.totalPayable) * 100 : 100
  const interestRatio = 100 - principalRatio
  const cardTint = isDark ? 0.78 : 0.92

  return (
    <section
      aria-label="Tổng quan khoản vay"
      className="relative shrink-0 overflow-hidden rounded-[28px] border border-teal-900/20 p-4 sm:p-5 dark:border-teal-400/20"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, #041d29 0%, #073947 46%, #095254 78%, #0c3b52 100%)'
          : 'linear-gradient(135deg, #073748 0%, #0c5f6c 45%, #0e7c74 78%, #155e75 100%)',
      }}
    >
      {/* Real-DOM luminous orbs & contour lines so GlassCard WebGL2 rims refract crisp shapes & vivid colour */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span
          className="absolute -top-14 left-[6%] size-52 rounded-full"
          style={{
            background: 'radial-gradient(circle, #34d399 0%, #0d9488 60%, transparent 100%)',
            opacity: isDark ? 0.45 : 0.72,
          }}
        />
        <span
          className="absolute -bottom-20 left-[38%] size-64 rounded-full"
          style={{
            background: 'radial-gradient(circle, #38bdf8 0%, #0284c7 55%, transparent 100%)',
            opacity: isDark ? 0.4 : 0.65,
          }}
        />
        <span
          className="absolute -top-12 right-[4%] size-56 rounded-full"
          style={{
            background: 'radial-gradient(circle, #fbbf24 0%, #f59e0b 45%, transparent 100%)',
            opacity: isDark ? 0.34 : 0.52,
          }}
        />
        <svg
          className="absolute inset-0 h-full w-full opacity-25"
          viewBox="0 0 900 280"
          preserveAspectRatio="none"
        >
          <path d="M0 210 Q 220 120, 450 185 T 900 130" fill="none" stroke="#ccfbf1" strokeWidth="2.5" />
          <path d="M0 245 Q 240 160, 480 215 T 900 165" fill="none" stroke="#bae6fd" strokeWidth="2" />
          <path d="M0 90 Q 280 20, 560 95 T 900 55" fill="none" stroke="#fde68a" strokeWidth="1.8" />
        </svg>
      </div>

      {/* Header metadata bar above the glass cards */}
      <div className="relative mb-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-white">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          {isReducing
            ? input.reducingVariant === 'emi'
              ? 'Dư nợ giảm dần · Trả góp đều (EMI)'
              : 'Dư nợ giảm dần · Gốc đều hàng tháng'
            : 'Dư nợ gốc · Lãi phẳng trên dư nợ ban đầu'}
        </span>
        <span className="tabular-nums text-white/95">
          {input.hasFloatingPhase && result.floatingStartMonth !== null ? (
            <>
              Cố định <strong className="font-semibold text-white">{formatRate(input.payableRate)}</strong> (
              {result.fixedWindowSummary
                ? `đến ${result.fixedWindowSummary.endDateLabel}`
                : `${result.effectiveFixedMonths}th`}
              ) → Thả nổi{' '}
              <strong className="font-semibold text-amber-200">
                {formatRate(result.firstFloatingPayableRate ?? input.floatingRate)}/năm
              </strong>
              {result.firstFloatingPayableRate !== null &&
                result.firstFloatingPayableRate < input.floatingRate && (
                  <span className="ml-1 font-semibold text-emerald-200">
                    (đã trừ ưu đãi)
                  </span>
                )}
            </>
          ) : (
            <>
              LS phải trả: <strong className="font-semibold text-white">{formatRate(input.payableRate)}/năm</strong>
              {input.preferentialRate > 0 && (
                <span className="ml-1.5 font-semibold text-emerald-200">
                  (Ưu đãi −{formatRate(input.preferentialRate)})
                </span>
              )}
            </>
          )}
        </span>
      </div>

      {/* Three compact high-contrast Liquid Glass summary cards */}
      <div className="relative grid grid-cols-1 gap-3 md:grid-cols-3">
        <GlassCard
          role="group"
          aria-label="Số tiền trả kỳ đầu tiên"
          tint={cardTint}
          blur={4}
          className="flex flex-col justify-between rounded-[22px] p-4"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="whitespace-nowrap text-[11px] font-bold tracking-wider text-slate-700 uppercase dark:text-slate-200">
              Kỳ 1 · {result.firstPeriod.dueDateLabel}
            </span>
            <span className="whitespace-nowrap rounded-md bg-teal-700/12 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-teal-900 dark:bg-teal-400/20 dark:text-teal-200">
              {result.firstPeriod.days} ngày
            </span>
          </div>
          <p className="mt-2 whitespace-nowrap font-mono text-[19px] leading-tight font-bold tracking-tight text-slate-950 tabular-nums xl:text-[23px] dark:text-white">
            {formatVND(result.firstMonthPayment)}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-slate-900/12 pt-2 text-[11px] font-medium whitespace-nowrap text-slate-700 tabular-nums dark:border-white/15 dark:text-slate-200">
            {result.floatingStartMonth !== null && result.firstFloatingPayment !== null ? (
              <>
                <span>Kỳ 2: {formatVNDCompact(result.secondMonthPayment)}</span>
                <span className="font-bold text-amber-800 dark:text-amber-300">
                  Kỳ {result.floatingStartMonth}: {formatVNDCompact(result.firstFloatingPayment)}
                </span>
              </>
            ) : isConstantMonthly ? (
              <>
                <span>Từ kỳ 2: {formatVNDCompact(result.secondMonthPayment)}</span>
                <span className="font-semibold text-slate-900 dark:text-white">{input.termMonths} kỳ</span>
              </>
            ) : (
              <>
                <span>Kỳ 2: {formatVNDCompact(result.secondMonthPayment)}</span>
                <span>Cuối: {formatVNDCompact(result.lastMonthPayment)}</span>
              </>
            )}
          </div>
        </GlassCard>

        <GlassCard
          role="group"
          aria-label="Tổng tiền lãi phải trả"
          tint={cardTint}
          blur={4}
          className="flex flex-col justify-between rounded-[22px] p-4"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="whitespace-nowrap text-[11px] font-bold tracking-wider text-slate-700 uppercase dark:text-slate-200">
              Tổng tiền lãi
            </span>
            <span className="whitespace-nowrap rounded-md bg-amber-600/15 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-amber-900 dark:bg-amber-400/20 dark:text-amber-200">
              {interestRatio.toFixed(1)}% tổng
            </span>
          </div>
          <p className="mt-2 whitespace-nowrap font-mono text-[19px] leading-tight font-bold tracking-tight text-amber-950 tabular-nums xl:text-[23px] dark:text-amber-200">
            {formatVND(result.totalInterest)}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-slate-900/12 pt-2 text-[11px] font-medium whitespace-nowrap tabular-nums dark:border-white/15">
            {result.totalInterestSaved > 0 ? (
              <>
                <span className="text-slate-700 dark:text-slate-200">Tiết kiệm ưu đãi</span>
                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                  −{formatVNDCompact(result.totalInterestSaved)}
                </span>
              </>
            ) : (
              <>
                <span className="text-slate-700 dark:text-slate-200">Theo LS cố định</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatVNDCompact(result.totalFixedInterest)}
                </span>
              </>
            )}
          </div>
        </GlassCard>

        <GlassCard
          role="group"
          aria-label="Tổng tiền gốc và lãi phải trả"
          tint={cardTint}
          blur={4}
          className="flex flex-col justify-between rounded-[22px] p-4"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="whitespace-nowrap text-[11px] font-bold tracking-wider text-slate-700 uppercase dark:text-slate-200">
              Tổng gốc + lãi
            </span>
            <span className="whitespace-nowrap rounded-md bg-sky-700/12 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-sky-900 dark:bg-sky-400/20 dark:text-sky-200">
              Gốc {formatVNDCompact(result.totalPrincipal)}
              {result.totalDisbursementCount > 1 ? ` · ${result.totalDisbursementCount} đợt` : ''}
            </span>
          </div>
          <p className="mt-2 whitespace-nowrap font-mono text-[19px] leading-tight font-bold tracking-tight text-slate-950 tabular-nums xl:text-[23px] dark:text-white">
            {formatVND(result.totalPayable)}
          </p>
          <div className="mt-2.5 border-t border-slate-900/12 pt-2 dark:border-white/15">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-900/15 dark:bg-white/15">
              <span
                className="h-full bg-sky-600 dark:bg-sky-400"
                style={{ width: `${Math.max(2, Math.min(98, principalRatio))}%` }}
              />
              <span
                className="h-full bg-amber-600 dark:bg-amber-400"
                style={{ width: `${Math.max(2, Math.min(98, interestRatio))}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[11px] font-medium whitespace-nowrap text-slate-700 tabular-nums dark:text-slate-200">
              <span>Gốc {principalRatio.toFixed(1)}%</span>
              <span>Lãi {interestRatio.toFixed(1)}%</span>
            </div>
          </div>
        </GlassCard>
      </div>
    </section>
  )
}
