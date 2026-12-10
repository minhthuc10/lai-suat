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
}

export function HeroSummaryStage({ input, result }: HeroSummaryStageProps) {
  const isReducing = input.method === 'reducing'
  const isConstantMonthly = !isReducing || (input.reducingVariant === 'emi' && input.preferentialAllTerm)
  const principalRatio = result.totalPayable > 0 ? (result.totalPrincipal / result.totalPayable) * 100 : 100
  const interestRatio = 100 - principalRatio

  return (
    <section
      aria-label="Tổng quan khoản vay"
      className="relative shrink-0 overflow-hidden rounded-[28px] p-4 sm:p-5"
      style={{
        background: 'linear-gradient(135deg, #062f3e 0%, #0b5663 45%, #0d7a72 78%, #155e75 100%)',
      }}
    >
      {/* Real-DOM luminous orbs & contour lines so GlassCard WebGL2 rims refract crisp shapes & vivid colour */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span
          className="absolute -top-14 left-[6%] size-52 rounded-full"
          style={{ background: 'radial-gradient(circle, #34d399 0%, #0d9488 60%, transparent 100%)', opacity: 0.72 }}
        />
        <span
          className="absolute -bottom-20 left-[38%] size-64 rounded-full"
          style={{ background: 'radial-gradient(circle, #38bdf8 0%, #0284c7 55%, transparent 100%)', opacity: 0.65 }}
        />
        <span
          className="absolute -top-12 right-[4%] size-56 rounded-full"
          style={{ background: 'radial-gradient(circle, #fbbf24 0%, #f59e0b 45%, transparent 100%)', opacity: 0.52 }}
        />
        <svg
          className="absolute inset-0 h-full w-full opacity-25"
          viewBox="0 0 900 280"
          preserveAspectRatio="none"
        >
          <path
            d="M0 210 Q 220 120, 450 185 T 900 130"
            fill="none"
            stroke="#ccfbf1"
            strokeWidth="2.5"
          />
          <path
            d="M0 245 Q 240 160, 480 215 T 900 165"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="2"
          />
          <path
            d="M0 90 Q 280 20, 560 95 T 900 55"
            fill="none"
            stroke="#fde68a"
            strokeWidth="1.8"
          />
        </svg>
      </div>

      {/* Header metadata bar above the glass cards */}
      <div className="relative mb-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-white/90">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          {isReducing
            ? input.reducingVariant === 'emi'
              ? 'Dư nợ giảm dần · Trả góp đều (EMI)'
              : 'Dư nợ giảm dần · Gốc đều hàng tháng'
            : 'Dư nợ gốc · Lãi phẳng trên dư nợ ban đầu'}
        </span>
        <span className="tabular-nums text-white/85">
          LS phải trả: <strong className="font-semibold text-white">{formatRate(input.payableRate)}/năm</strong>
          {input.preferentialRate > 0 && (
            <span className="ml-1.5 text-emerald-200">
              (Ưu đãi −{formatRate(input.preferentialRate)})
            </span>
          )}
        </span>
      </div>

      {/* Three compact Liquid Glass summary cards */}
      <div className="relative grid grid-cols-1 gap-3 md:grid-cols-3">
        <GlassCard
          role="group"
          aria-label="Số tiền trả hàng tháng"
          tint={0.78}
          blur={3}
          className="flex flex-col justify-between rounded-[22px] p-4"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="whitespace-nowrap text-[11px] font-semibold tracking-wider uppercase opacity-65">
              {isConstantMonthly ? 'Trả hàng tháng' : 'Trả tháng đầu'}
            </span>
            <span className="whitespace-nowrap text-[11px] font-semibold tabular-nums text-teal-800">
              {input.termMonths} kỳ
            </span>
          </div>
          <p className="mt-2 whitespace-nowrap font-mono text-[19px] leading-tight font-semibold tracking-tight tabular-nums xl:text-[23px]">
            {formatVND(result.firstMonthPayment)}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-black/10 pt-2 text-[11px] whitespace-nowrap tabular-nums opacity-75">
            {isConstantMonthly ? (
              <>
                <span>Cố định mỗi kỳ</span>
                <span className="font-semibold">{formatVNDCompact(result.averageMonthlyPayment)}/th</span>
              </>
            ) : (
              <>
                <span>Cuối: {formatVNDCompact(result.lastMonthPayment)}</span>
                <span>TB: {formatVNDCompact(result.averageMonthlyPayment)}</span>
              </>
            )}
          </div>
        </GlassCard>

        <GlassCard
          role="group"
          aria-label="Tổng tiền lãi phải trả"
          tint={0.78}
          blur={3}
          className="flex flex-col justify-between rounded-[22px] p-4"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="whitespace-nowrap text-[11px] font-semibold tracking-wider uppercase opacity-65">
              Tổng tiền lãi
            </span>
            <span className="whitespace-nowrap text-[11px] font-semibold tabular-nums text-amber-800">
              {interestRatio.toFixed(1)}% tổng
            </span>
          </div>
          <p className="mt-2 whitespace-nowrap font-mono text-[19px] leading-tight font-semibold tracking-tight tabular-nums text-amber-950 xl:text-[23px]">
            {formatVND(result.totalInterest)}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-black/10 pt-2 text-[11px] whitespace-nowrap tabular-nums">
            {result.totalInterestSaved > 0 ? (
              <>
                <span className="opacity-70">Tiết kiệm ưu đãi</span>
                <span className="font-semibold text-emerald-800">
                  −{formatVNDCompact(result.totalInterestSaved)}
                </span>
              </>
            ) : (
              <>
                <span className="opacity-70">Theo LS cố định</span>
                <span className="font-medium opacity-80">{formatVNDCompact(result.totalFixedInterest)}</span>
              </>
            )}
          </div>
        </GlassCard>

        <GlassCard
          role="group"
          aria-label="Tổng tiền gốc và lãi phải trả"
          tint={0.78}
          blur={3}
          className="flex flex-col justify-between rounded-[22px] p-4"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="whitespace-nowrap text-[11px] font-semibold tracking-wider uppercase opacity-65">
              Tổng gốc + lãi
            </span>
            <span className="whitespace-nowrap text-[11px] font-semibold tabular-nums text-sky-900">
              Gốc {formatVNDCompact(result.totalPrincipal)}
            </span>
          </div>
          <p className="mt-2 whitespace-nowrap font-mono text-[19px] leading-tight font-semibold tracking-tight tabular-nums xl:text-[23px]">
            {formatVND(result.totalPayable)}
          </p>
          <div className="mt-2.5 border-t border-black/10 pt-2">
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-black/10">
              <span
                className="h-full bg-sky-700"
                style={{ width: `${Math.max(2, Math.min(98, principalRatio))}%` }}
              />
              <span
                className="h-full bg-amber-600"
                style={{ width: `${Math.max(2, Math.min(98, interestRatio))}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[11px] whitespace-nowrap tabular-nums opacity-75">
              <span>Gốc {principalRatio.toFixed(1)}%</span>
              <span>Lãi {interestRatio.toFixed(1)}%</span>
            </div>
          </div>
        </GlassCard>
      </div>
    </section>
  )
}
