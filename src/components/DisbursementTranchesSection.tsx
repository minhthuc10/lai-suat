import { Add01Icon, Delete02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Field, FieldLabel } from '@ui-sdk/react/field'

import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { toast } from '@/components/liquid-glass/glass-toast'
import {
  formatVND,
  formatVNDCompact,
  suggestNextDisbursementDate,
  type AdditionalDisbursement,
  type LoanCalculationResult,
  type LoanInput,
} from '@/lib/loan-calculator'

interface DisbursementTranchesSectionProps {
  input: LoanInput
  result: LoanCalculationResult
  isDark: boolean
  onChange: (patch: Partial<LoanInput>) => void
}

function formatDigits(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return ''
  return Math.round(amount).toLocaleString('vi-VN')
}

function parseDigits(text: string): number {
  const digits = text.replace(/[^\d]/g, '')
  if (!digits) return 0
  return Math.min(100_000_000_000, Number(digits))
}

const TRANCHE_QUICK_AMOUNTS = [
  { label: '200tr', value: 200_000_000 },
  { label: '500tr', value: 500_000_000 },
  { label: '1 tỷ', value: 1_000_000_000 },
]

export function DisbursementTranchesSection({
  input,
  result,
  isDark,
  onChange,
}: DisbursementTranchesSectionProps) {
  const tranches = input.additionalDisbursements ?? []
  const controlTheme = isDark ? 'dark' : 'light'

  const handleAddTranche = () => {
    const lastDate =
      tranches.length > 0 ? tranches[tranches.length - 1].date : input.disbursementDate
    const nextDate = suggestNextDisbursementDate(lastDate, 3)
    const nextIndex = tranches.length + 2
    const created: AdditionalDisbursement = {
      id: `tranche-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `Đợt ${nextIndex}`,
      date: nextDate,
      amount: 500_000_000,
    }
    onChange({
      additionalDisbursements: [...tranches, created],
    })
  }

  const handleUpdateTranche = (id: string, patch: Partial<AdditionalDisbursement>) => {
    onChange({
      additionalDisbursements: tranches.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    })
  }

  const handleDeleteTranche = (target: AdditionalDisbursement) => {
    const previous = tranches
    const remaining = tranches
      .filter((item) => item.id !== target.id)
      .map((item, idx) => ({
        ...item,
        label: /^Đợt \d+$/.test(item.label) ? `Đợt ${idx + 2}` : item.label,
      }))
    onChange({ additionalDisbursements: remaining })
    toast('Đã xóa đợt giải ngân', {
      description: `${target.label} · ${formatVNDCompact(target.amount)}`,
      action: {
        label: 'Hoàn tác',
        onAction: () => {
          onChange({ additionalDisbursements: previous })
        },
      },
    })
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-300/80 bg-slate-100/90 p-3.5 dark:border-slate-700/80 dark:bg-[#132334]">
      <div>
        <h2 className="text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-100">
          Giải ngân &amp; Ngày trả định kỳ
        </h2>
        <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          Kỳ 1 và các đợt giải ngân thêm tính lãi theo số ngày thực tế đến ngày định kỳ
        </p>
      </div>

      {/* Tranche 1 date + Monthly recurring due day */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Field name="disbursementDate" className="flex flex-col gap-1.5">
          <FieldLabel className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            Ngày giải ngân đợt 1
          </FieldLabel>
          <GlassInput
            id="input-disbursement-date"
            size="md"
            material="tinted"
            className="w-full bg-white text-slate-950 ring-1 ring-slate-300/90 dark:bg-[#0b1622] dark:text-white dark:ring-slate-600/80"
            inputClassName="font-mono text-xs font-semibold tabular-nums text-slate-950 dark:text-white"
            type="date"
            clearable={false}
            value={input.disbursementDate}
            onValueChange={(val) => {
              if (val) onChange({ disbursementDate: val })
            }}
          />
        </Field>

        <Field name="monthlyDueDay" className="flex flex-col gap-1.5">
          <FieldLabel className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            Ngày trả định kỳ
          </FieldLabel>
          <GlassInput
            id="input-due-day"
            size="md"
            material="tinted"
            className="w-full bg-white text-slate-950 ring-1 ring-slate-300/90 dark:bg-[#0b1622] dark:text-white dark:ring-slate-600/80"
            inputClassName="font-mono font-bold tabular-nums text-slate-950 dark:text-white"
            type="number"
            min={1}
            max={31}
            clearable={false}
            end={
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                hàng tháng
              </span>
            }
            value={String(input.monthlyDueDay)}
            onValueChange={(raw) => {
              const num = Number(raw)
              if (!Number.isFinite(num) || num < 1) return
              onChange({ monthlyDueDay: Math.max(1, Math.min(31, Math.round(num))) })
            }}
          />
        </Field>
      </div>

      {/* Quick recurring due day chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[5, 10, 15, 20, 25].map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => onChange({ monthlyDueDay: day })}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
              input.monthlyDueDay === day
                ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                : 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-200/70 dark:bg-[#0b1622] dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-800'
            }`}
          >
            Ngày {day}
          </button>
        ))}
      </div>

      {/* Live Period 1 calculation summary */}
      <div className="space-y-1.5 rounded-xl border border-teal-600/30 bg-teal-50/75 px-3 py-2.5 text-xs tabular-nums dark:border-teal-400/30 dark:bg-teal-950/50">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-semibold text-teal-950 dark:text-teal-200">
            Kỳ 1: {result.firstPeriod.disbursementDateLabel} → {result.firstPeriod.dueDateLabel}
          </span>
          <span className="rounded-md bg-teal-700 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-teal-400 dark:text-slate-950">
            {result.firstPeriod.days} ngày
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-700 dark:text-slate-200">
          <span>
            Lãi kỳ 1:{' '}
            <strong className="font-mono font-bold text-amber-900 dark:text-amber-300">
              {formatVND(result.firstPeriod.interestPayment)}
            </strong>
          </span>
          <span>
            Tổng trả kỳ 1:{' '}
            <strong className="font-mono font-bold text-slate-950 dark:text-white">
              {formatVND(result.firstPeriod.totalPayment)}
            </strong>
          </span>
        </div>
      </div>

      {/* Optional shift to next month when disbursement day < due day in same month */}
      {result.firstPeriod.canShiftToNextMonth && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-300/70 pt-2.5 dark:border-slate-700/80">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Dời kỳ 1 sang tháng kế tiếp
            </p>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {input.shiftFirstPeriodToNextMonth
                ? 'Đang gộp kỳ 1 sang ngày định kỳ của tháng sau'
                : 'Đang thu kỳ 1 ngay tại ngày định kỳ trong cùng tháng giải ngân'}
            </p>
          </div>
          <Switch
            label=""
            aria-label="Dời kỳ thanh toán đầu tiên sang tháng kế tiếp"
            size="sm"
            color={isDark ? '#14b8a6' : '#0f766e'}
            theme={controlTheme}
            checked={input.shiftFirstPeriodToNextMonth}
            onChange={(checked) => onChange({ shiftFirstPeriodToNextMonth: checked })}
          />
        </div>
      )}

      {/* Additional Disbursement Tranches (Đợt 2, Đợt 3...) */}
      <div className="space-y-2.5 border-t border-slate-300/70 pt-3 dark:border-slate-700/80">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Các đợt giải ngân tiếp theo
            </p>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {tranches.length === 0
                ? 'Vào thêm tiền vào các tháng sau theo tiến độ'
                : `Tổng giải ngân (${result.totalDisbursementCount} đợt): ${formatVNDCompact(result.totalPrincipal)}`}
            </p>
          </div>
          <GlassButton
            id="btn-add-tranche"
            size="sm"
            material="tinted"
            className="bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950"
            icon={<HugeiconsIcon icon={Add01Icon} />}
            iconPosition="start"
            onClick={handleAddTranche}
          >
            Thêm đợt
          </GlassButton>
        </div>

        {tranches.length > 0 && (
          <div className="space-y-2.5">
            {tranches.map((tranche, index) => {
              const assignment = result.trancheAssignments.find((a) => a.id === tranche.id)
              return (
                <div
                  key={tranche.id}
                  data-tranche-index={index + 2}
                  className="space-y-2 rounded-xl border border-slate-300/80 bg-white p-3 dark:border-slate-700 dark:bg-[#0b1622]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-teal-700/15 px-2 py-0.5 text-[11px] font-bold text-teal-900 dark:bg-teal-400/20 dark:text-teal-200">
                        {tranche.label}
                      </span>
                      {assignment && !assignment.outOfTerm && assignment.periodMonth !== null ? (
                        <span className="text-[11px] font-semibold tabular-nums text-emerald-800 dark:text-emerald-300">
                          Vào kỳ {assignment.periodMonth} · {assignment.interestDays} ngày lãi
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          Ngày nằm sau kỳ cuối của khoản vay
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Xóa ${tranche.label}`}
                      onClick={() => handleDeleteTranche(tranche)}
                      className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Field name={`tranche-date-${tranche.id}`} className="flex flex-col gap-1">
                      <FieldLabel className="text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                        Ngày giải ngân
                      </FieldLabel>
                      <GlassInput
                        id={`input-tranche-date-${index + 2}`}
                        size="sm"
                        material="tinted"
                        className="w-full bg-slate-50 text-slate-950 ring-1 ring-slate-300/80 dark:bg-[#132334] dark:text-white dark:ring-slate-600/80"
                        inputClassName="font-mono text-xs font-semibold tabular-nums text-slate-950 dark:text-white"
                        type="date"
                        clearable={false}
                        value={tranche.date}
                        onValueChange={(val) => {
                          if (val) handleUpdateTranche(tranche.id, { date: val })
                        }}
                      />
                    </Field>

                    <Field name={`tranche-amount-${tranche.id}`} className="flex flex-col gap-1">
                      <FieldLabel className="flex items-center justify-between text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                        <span>Số tiền thêm</span>
                        <span className="font-mono text-teal-800 dark:text-teal-300">
                          {formatVNDCompact(tranche.amount)}
                        </span>
                      </FieldLabel>
                      <GlassInput
                        id={`input-tranche-amount-${index + 2}`}
                        size="sm"
                        material="tinted"
                        className="w-full bg-slate-50 text-slate-950 ring-1 ring-slate-300/80 dark:bg-[#132334] dark:text-white dark:ring-slate-600/80"
                        inputClassName="font-mono text-xs font-bold tabular-nums text-slate-950 dark:text-white"
                        type="text"
                        inputMode="numeric"
                        clearable={false}
                        end={
                          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                            ₫
                          </span>
                        }
                        value={formatDigits(tranche.amount)}
                        onValueChange={(raw) =>
                          handleUpdateTranche(tranche.id, { amount: parseDigits(raw) })
                        }
                        placeholder="500.000.000"
                      />
                    </Field>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {TRANCHE_QUICK_AMOUNTS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleUpdateTranche(tranche.id, { amount: opt.value })}
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums transition-colors ${
                          tranche.amount === opt.value
                            ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                            : 'bg-slate-100 text-slate-700 ring-1 ring-slate-300/80 hover:bg-slate-200 dark:bg-[#132334] dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-800'
                        }`}
                      >
                        +{opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}

            {/* Multi-tranche total summary strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs font-semibold tabular-nums dark:border-slate-700 dark:bg-[#0b1622]">
              <span className="text-slate-700 dark:text-slate-300">
                Tổng {result.totalDisbursementCount} đợt giải ngân
              </span>
              <span className="font-mono font-bold text-teal-900 dark:text-teal-300">
                {formatVND(result.totalPrincipal)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
