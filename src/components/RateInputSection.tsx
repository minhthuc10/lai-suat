import { Field, FieldLabel } from '@ui-sdk/react/field'
import { useEffect, useState } from 'react'

import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import {
  addMonthsToIsoDate,
  formatRate,
  formatVND,
  type DurationMode,
  type LoanCalculationResult,
  type LoanInput,
} from '@/lib/loan-calculator'

interface RateInputSectionProps {
  input: LoanInput
  result: LoanCalculationResult
  isDark: boolean
  onChange: (patch: Partial<LoanInput>) => void
}

function roundRate(val: number): number {
  return Math.round(Math.max(0, Math.min(100, val)) * 100) / 100
}

function parseRateText(raw: string): number | null {
  const normalized = raw.replace(',', '.').trim()
  if (normalized === '' || normalized === '.') return 0
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed) || parsed < 0) return null
  return Math.min(100, parsed)
}

function toRateText(value: number): string {
  return String(Number(value.toFixed(2)))
}

const FIXED_MONTH_PRESETS = [12, 18, 24, 36, 60]
const PROMO_MONTH_PRESETS = [12, 24, 36, 48, 60]
const FIXED_DATE_OFFSETS = [
  { label: '+1 năm', months: 12 },
  { label: '+18 tháng', months: 18 },
  { label: '+2 năm', months: 24 },
  { label: '+3 năm', months: 36 },
]
const PROMO_DATE_OFFSETS = [
  { label: '+1 năm', months: 12 },
  { label: '+2 năm', months: 24 },
  { label: '+3 năm', months: 36 },
  { label: '+5 năm', months: 60 },
]
const FLOATING_RATE_PRESETS = [11, 12, 12.5, 13.5, 14]

export function RateInputSection({ input, result, isDark, onChange }: RateInputSectionProps) {
  const [fixedText, setFixedText] = useState(() => toRateText(input.fixedRate))
  const [prefText, setPrefText] = useState(() => toRateText(input.preferentialRate))
  const [payableText, setPayableText] = useState(() => toRateText(input.payableRate))
  const [floatingText, setFloatingText] = useState(() => toRateText(input.floatingRate))
  const [fixedMonthsText, setFixedMonthsText] = useState(() => String(input.fixedSupportMonths))
  const [promoMonthsText, setPromoMonthsText] = useState(() => String(input.preferentialMonths))

  // Sync local text when external preset/reset/slider updates input
  useEffect(() => {
    const parsedFixed = parseRateText(fixedText)
    if (parsedFixed === null || Math.abs(parsedFixed - input.fixedRate) > 0.001) {
      setFixedText(toRateText(input.fixedRate))
    }
    const parsedPref = parseRateText(prefText)
    if (parsedPref === null || Math.abs(parsedPref - input.preferentialRate) > 0.001) {
      setPrefText(toRateText(input.preferentialRate))
    }
    const parsedPayable = parseRateText(payableText)
    if (parsedPayable === null || Math.abs(parsedPayable - input.payableRate) > 0.001) {
      setPayableText(toRateText(input.payableRate))
    }
    const parsedFloating = parseRateText(floatingText)
    if (parsedFloating === null || Math.abs(parsedFloating - input.floatingRate) > 0.001) {
      setFloatingText(toRateText(input.floatingRate))
    }
    if (fixedMonthsText !== '' && Number(fixedMonthsText) !== input.fixedSupportMonths) {
      setFixedMonthsText(String(input.fixedSupportMonths))
    }
    if (promoMonthsText !== '' && Number(promoMonthsText) !== input.preferentialMonths) {
      setPromoMonthsText(String(input.preferentialMonths))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    input.fixedRate,
    input.preferentialRate,
    input.payableRate,
    input.floatingRate,
    input.fixedSupportMonths,
    input.preferentialMonths,
  ])

  const handleFixedChange = (raw: string) => {
    setFixedText(raw)
    const val = parseRateText(raw)
    if (val === null) return
    const fixed = roundRate(val)
    const payable = roundRate(Math.max(0, fixed - input.preferentialRate))
    setPayableText(toRateText(payable))
    onChange({ fixedRate: fixed, payableRate: payable })
  }

  const handlePreferentialChange = (raw: string) => {
    setPrefText(raw)
    const val = parseRateText(raw)
    if (val === null) return
    const pref = roundRate(val)
    const payable = roundRate(Math.max(0, input.fixedRate - pref))
    setPayableText(toRateText(payable))
    onChange({ preferentialRate: pref, payableRate: payable })
  }

  const handlePayableChange = (raw: string) => {
    setPayableText(raw)
    const val = parseRateText(raw)
    if (val === null) return
    const payable = roundRate(val)
    const pref = roundRate(Math.max(0, input.fixedRate - payable))
    setPrefText(toRateText(pref))
    onChange({ payableRate: payable, preferentialRate: pref })
  }

  const handleFloatingChange = (raw: string) => {
    setFloatingText(raw)
    const val = parseRateText(raw)
    if (val === null) return
    onChange({ floatingRate: roundRate(val) })
  }

  // Independent limits: both fixed support duration AND preferential duration can go up to termMonths
  const maxTermMonths = Math.max(1, input.termMonths)
  const clampedPromoMonths = Math.max(1, Math.min(input.preferentialMonths, maxTermMonths))
  const clampedFixedMonths = Math.max(1, Math.min(input.fixedSupportMonths, maxTermMonths))
  const sliderTheme = isDark ? 'dark' : 'light'

  const handleFixedModeChange = (mode: DurationMode) => {
    if (mode === 'until-date') {
      const targetDate =
        input.fixedEndDate || addMonthsToIsoDate(input.disbursementDate, clampedFixedMonths)
      onChange({ fixedDurationMode: 'until-date', fixedEndDate: targetDate })
    } else {
      onChange({ fixedDurationMode: 'months' })
    }
  }

  const handlePromoModeChange = (mode: DurationMode) => {
    if (mode === 'until-date') {
      const targetDate =
        input.preferentialEndDate || addMonthsToIsoDate(input.disbursementDate, clampedPromoMonths)
      onChange({ preferentialDurationMode: 'until-date', preferentialEndDate: targetDate })
    } else {
      onChange({ preferentialDurationMode: 'months' })
    }
  }

  const updateFixedMonths = (months: number) => {
    const clamped = Math.max(1, Math.min(maxTermMonths, months))
    onChange({
      fixedSupportMonths: clamped,
      fixedEndDate: addMonthsToIsoDate(input.disbursementDate, clamped),
    })
  }

  const updatePromoMonths = (months: number) => {
    const clamped = Math.max(1, Math.min(maxTermMonths, months))
    onChange({
      preferentialMonths: clamped,
      preferentialEndDate: addMonthsToIsoDate(input.disbursementDate, clamped),
    })
  }

  return (
    <div className="space-y-3 rounded-2xl border border-slate-300/80 bg-slate-100/90 p-3.5 dark:border-slate-700/80 dark:bg-[#132334]">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-100">
            Cấu trúc lãi suất (%/năm)
          </h2>
          <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Tự đồng bộ 3 cột: Cố định − Ưu đãi = Mình phải trả
          </p>
        </div>
      </div>

      {/* 3 explicit rate input columns requested by user */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Field name="fixedRate" className="flex flex-col gap-1.5">
          <FieldLabel className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
            Lãi suất cố định
          </FieldLabel>
          <GlassInput
            id="input-fixed-rate"
            size="md"
            material="tinted"
            className="w-full bg-white text-slate-950 ring-1 ring-slate-300/90 dark:bg-[#0b1622] dark:text-white dark:ring-slate-600/80"
            inputClassName="font-mono font-bold tabular-nums text-slate-950 dark:text-white"
            type="text"
            inputMode="decimal"
            clearable={false}
            end={<span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">%</span>}
            value={fixedText}
            onValueChange={(v) => handleFixedChange(v)}
            placeholder="10.5"
            aria-label="Lãi suất cố định phần trăm một năm"
          />
        </Field>

        <Field name="preferentialRate" className="flex flex-col gap-1.5">
          <FieldLabel className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
            Lãi suất ưu đãi (−)
          </FieldLabel>
          <GlassInput
            id="input-preferential-rate"
            size="md"
            material="tinted"
            className="w-full bg-emerald-50 text-emerald-950 ring-1 ring-emerald-400/70 dark:bg-emerald-950 dark:text-emerald-50 dark:ring-emerald-500/50"
            inputClassName="font-mono font-bold tabular-nums text-emerald-950 dark:text-emerald-100"
            type="text"
            inputMode="decimal"
            clearable={false}
            end={<span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">%</span>}
            value={prefText}
            onValueChange={(v) => handlePreferentialChange(v)}
            placeholder="3.0"
            aria-label="Lãi suất được ưu đãi phần trăm một năm"
          />
        </Field>

        <Field name="payableRate" className="flex flex-col gap-1.5">
          <FieldLabel className="text-[11px] font-bold text-teal-900 dark:text-teal-300">
            Lãi suất phải trả (=)
          </FieldLabel>
          <GlassInput
            id="input-payable-rate"
            size="md"
            material="tinted"
            className="w-full bg-teal-50 text-teal-950 ring-1 ring-teal-500/70 dark:bg-teal-950 dark:text-teal-50 dark:ring-teal-400/55"
            inputClassName="font-mono font-bold tabular-nums text-teal-950 dark:text-teal-100"
            type="text"
            inputMode="decimal"
            clearable={false}
            end={<span className="text-[11px] font-bold text-teal-800 dark:text-teal-300">%</span>}
            value={payableText}
            onValueChange={(v) => handlePayableChange(v)}
            placeholder="7.5"
            aria-label="Lãi suất mình phải trả phần trăm một năm"
          />
        </Field>
      </div>

      {/* Live equation & savings pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300/75 bg-white px-3 py-2 text-xs tabular-nums dark:border-slate-700/80 dark:bg-[#0b1622]">
        <div className="flex flex-wrap items-center gap-1.5 text-slate-700 dark:text-slate-300">
          <span className="font-mono font-bold text-slate-900 dark:text-white">{formatRate(input.fixedRate)}</span>
          <span className="font-bold text-slate-500 dark:text-slate-400">−</span>
          <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
            {formatRate(input.preferentialRate)}
          </span>
          <span className="font-bold text-slate-500 dark:text-slate-400">=</span>
          <span className="font-mono font-bold text-teal-900 dark:text-teal-300">
            {formatRate(input.payableRate)}/năm
          </span>
        </div>
        {result.totalInterestSaved > 0 && (
          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
            Tiết kiệm <strong className="font-mono font-bold">{formatVND(result.totalInterestSaved)}</strong>
          </span>
        )}
      </div>

      {/* 1. Fixed Rate Support Duration -> Floating Rate Phase (months OR expiration date) */}
      <div className="space-y-2.5 border-t border-slate-300/70 pt-3 dark:border-slate-700/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Thời gian lãi suất cố định
          </span>
          <GlassTabs
            aria-label="Chế độ lãi suất cố định và thả nổi"
            size="sm"
            value={input.hasFloatingPhase ? 'floating' : 'all-fixed'}
            onValueChange={(v) => onChange({ hasFloatingPhase: v === 'floating' })}
            options={[
              { value: 'all-fixed', label: 'Cố định toàn kỳ' },
              { value: 'floating', label: 'Cố định → Thả nổi' },
            ]}
          />
        </div>

        {input.hasFloatingPhase && (
          <div className="space-y-3 rounded-xl border border-amber-400/60 bg-white p-3 dark:border-amber-500/40 dark:bg-[#0b1622]">
            {/* Duration Mode Switcher: By Months vs By Expiration Date */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                Tính thời hạn cố định theo
              </span>
              <div
                role="group"
                aria-label="Cách tính thời hạn lãi suất cố định"
                className="inline-flex rounded-full bg-slate-100 p-0.5 ring-1 ring-slate-300/80 dark:bg-[#132334] dark:ring-slate-700"
              >
                <button
                  type="button"
                  id="btn-fixed-mode-months"
                  onClick={() => handleFixedModeChange('months')}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    input.fixedDurationMode !== 'until-date'
                      ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950'
                      : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Số tháng
                </button>
                <button
                  type="button"
                  id="btn-fixed-mode-date"
                  onClick={() => handleFixedModeChange('until-date')}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    input.fixedDurationMode === 'until-date'
                      ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950'
                      : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Ngày hết hạn
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {input.fixedDurationMode === 'until-date' ? (
                <Field name="fixedEndDate" className="flex flex-col gap-1">
                  <FieldLabel className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    Ngày hết hạn LS cố định
                  </FieldLabel>
                  <GlassInput
                    id="input-fixed-end-date"
                    size="sm"
                    material="tinted"
                    className="w-full bg-slate-50 text-slate-950 ring-1 ring-slate-300/80 dark:bg-[#132334] dark:text-white dark:ring-slate-600/80"
                    inputClassName="font-mono text-xs font-bold tabular-nums text-slate-950 dark:text-white"
                    type="date"
                    clearable={false}
                    value={input.fixedEndDate}
                    onValueChange={(val) => {
                      if (val) onChange({ fixedEndDate: val })
                    }}
                  />
                </Field>
              ) : (
                <Field name="fixedSupportMonths" className="flex flex-col gap-1">
                  <FieldLabel className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    Số tháng LS cố định
                  </FieldLabel>
                  <GlassInput
                    id="input-fixed-months"
                    size="sm"
                    material="tinted"
                    className="w-full bg-slate-50 text-slate-950 ring-1 ring-slate-300/80 dark:bg-[#132334] dark:text-white dark:ring-slate-600/80"
                    inputClassName="font-mono font-bold tabular-nums text-slate-950 dark:text-white"
                    type="text"
                    inputMode="numeric"
                    clearable={false}
                    end={<span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">tháng</span>}
                    value={fixedMonthsText}
                    onValueChange={(raw) => {
                      const digits = raw.replace(/[^\d]/g, '')
                      setFixedMonthsText(digits)
                      if (!digits) return
                      updateFixedMonths(Number(digits))
                    }}
                    onBlur={() => setFixedMonthsText(String(clampedFixedMonths))}
                  />
                </Field>
              )}

              <Field name="floatingRate" className="flex flex-col gap-1">
                <FieldLabel className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  Lãi suất thả nổi sau đó
                </FieldLabel>
                <GlassInput
                  id="input-floating-rate"
                  size="sm"
                  material="tinted"
                  className="w-full bg-amber-50 text-amber-950 ring-1 ring-amber-400/75 dark:bg-amber-950/70 dark:text-amber-100 dark:ring-amber-500/50"
                  inputClassName="font-mono font-bold tabular-nums text-amber-950 dark:text-amber-100"
                  type="text"
                  inputMode="decimal"
                  clearable={false}
                  end={<span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">%</span>}
                  value={floatingText}
                  onValueChange={(v) => handleFloatingChange(v)}
                  placeholder="12.5"
                  aria-label="Lãi suất thả nổi phần trăm một năm"
                />
              </Field>
            </div>

            {input.fixedDurationMode === 'until-date' ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {FIXED_DATE_OFFSETS.map((opt) => {
                    const target = addMonthsToIsoDate(input.disbursementDate, opt.months)
                    return (
                      <button
                        key={opt.months}
                        type="button"
                        onClick={() => onChange({ fixedEndDate: target })}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                          input.fixedEndDate === target
                            ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950'
                            : 'bg-slate-100 text-slate-800 ring-1 ring-slate-300/80 hover:bg-slate-200 dark:bg-[#132334] dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
                {result.fixedWindowSummary && (
                  <p className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium tabular-nums text-slate-700 dark:bg-[#132334] dark:text-slate-200">
                    Cố định đến <strong className="font-mono font-bold">{result.fixedWindowSummary.endDateLabel}</strong>{' '}
                    ({result.fixedWindowSummary.totalDaysFromDisbursement.toLocaleString('vi-VN')} ngày · hết kỳ{' '}
                    {result.fixedWindowSummary.lastCoveredPeriod})
                  </p>
                )}
              </div>
            ) : (
              <>
                <RangeSlider
                  label=""
                  showValue={false}
                  size="sm"
                  color={isDark ? '#f59e0b' : '#d97706'}
                  theme={sliderTheme}
                  min={1}
                  max={maxTermMonths}
                  step={1}
                  value={clampedFixedMonths}
                  onChange={(val) => updateFixedMonths(val)}
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {FIXED_MONTH_PRESETS.filter((m) => m <= maxTermMonths).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateFixedMonths(m)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                        clampedFixedMonths === m
                          ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950'
                          : 'bg-slate-100 text-slate-800 ring-1 ring-slate-300/80 hover:bg-slate-200 dark:bg-[#132334] dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-800'
                      }`}
                    >
                      {m} tháng
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Quick floating rate pills */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-700/80">
              <span className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                Thả nổi nhanh:
              </span>
              {FLOATING_RATE_PRESETS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => {
                    setFloatingText(toRateText(rate))
                    onChange({ floatingRate: rate })
                  }}
                  className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums transition-colors ${
                    Math.abs(input.floatingRate - rate) < 0.01
                      ? 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950'
                      : 'bg-amber-50/80 text-amber-900 ring-1 ring-amber-300/80 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-500/40 dark:hover:bg-amber-950/70'
                  }`}
                >
                  {formatRate(rate)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Independent Preferential Interest Duration (all-term OR by months OR by expiration date) */}
      <div className="border-t border-slate-300/70 pt-3 dark:border-slate-700/80">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Áp dụng ưu đãi toàn kỳ vay
            </p>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {input.preferentialAllTerm
                ? `Giảm ${formatRate(input.preferentialRate)}/năm cho cả ${input.termMonths} tháng (kể cả thả nổi)`
                : input.preferentialDurationMode === 'until-date' && result.preferentialWindowSummary
                  ? `Giảm ${formatRate(input.preferentialRate)}/năm đến ngày ${result.preferentialWindowSummary.endDateLabel}`
                  : `Giảm ${formatRate(input.preferentialRate)}/năm trong ${clampedPromoMonths} tháng đầu (độc lập với LS cố định)`}
            </p>
          </div>
          <Switch
            label=""
            aria-label="Áp dụng ưu đãi lãi suất toàn kỳ vay"
            size="sm"
            color={isDark ? '#10b981' : '#059669'}
            theme={sliderTheme}
            checked={input.preferentialAllTerm}
            onChange={(checked) => onChange({ preferentialAllTerm: checked })}
          />
        </div>

        {!input.preferentialAllTerm && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-emerald-400/50 bg-white p-3 dark:border-emerald-500/40 dark:bg-[#0b1622]">
            {/* Preferential Duration Mode Switcher: By Months vs By Expiration Date */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                Tính thời hạn ưu đãi theo
              </span>
              <div
                role="group"
                aria-label="Cách tính thời hạn ưu đãi lãi suất"
                className="inline-flex rounded-full bg-slate-100 p-0.5 ring-1 ring-slate-300/80 dark:bg-[#132334] dark:ring-slate-700"
              >
                <button
                  type="button"
                  id="btn-promo-mode-months"
                  onClick={() => handlePromoModeChange('months')}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    input.preferentialDurationMode !== 'until-date'
                      ? 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-slate-950'
                      : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Số tháng
                </button>
                <button
                  type="button"
                  id="btn-promo-mode-date"
                  onClick={() => handlePromoModeChange('until-date')}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    input.preferentialDurationMode === 'until-date'
                      ? 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-slate-950'
                      : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Ngày hết hạn
                </button>
              </div>
            </div>

            {input.preferentialDurationMode === 'until-date' ? (
              <div className="space-y-2">
                <Field name="preferentialEndDate" className="flex flex-col gap-1">
                  <FieldLabel className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    Ngày hết hạn ưu đãi lãi suất
                  </FieldLabel>
                  <GlassInput
                    id="input-promo-end-date"
                    size="sm"
                    material="tinted"
                    className="w-full bg-emerald-50/80 text-emerald-950 ring-1 ring-emerald-400/60 dark:bg-emerald-950/60 dark:text-emerald-50 dark:ring-emerald-500/45"
                    inputClassName="font-mono text-xs font-bold tabular-nums text-emerald-950 dark:text-emerald-50"
                    type="date"
                    clearable={false}
                    value={input.preferentialEndDate}
                    onValueChange={(val) => {
                      if (val) onChange({ preferentialEndDate: val })
                    }}
                  />
                </Field>

                <div className="flex flex-wrap gap-1.5">
                  {PROMO_DATE_OFFSETS.map((opt) => {
                    const target = addMonthsToIsoDate(input.disbursementDate, opt.months)
                    return (
                      <button
                        key={opt.months}
                        type="button"
                        onClick={() => onChange({ preferentialEndDate: target })}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                          input.preferentialEndDate === target
                            ? 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-slate-950'
                            : 'bg-slate-100 text-slate-800 ring-1 ring-slate-300/80 hover:bg-slate-200 dark:bg-[#132334] dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>

                {result.preferentialWindowSummary && (
                  <p className="rounded-lg bg-emerald-50/80 px-2.5 py-1.5 text-[11px] font-medium tabular-nums text-emerald-950 dark:bg-emerald-950/45 dark:text-emerald-200">
                    Ưu đãi đến <strong className="font-mono font-bold">{result.preferentialWindowSummary.endDateLabel}</strong>{' '}
                    ({result.preferentialWindowSummary.totalDaysFromDisbursement.toLocaleString('vi-VN')} ngày · hết kỳ{' '}
                    {result.preferentialWindowSummary.lastCoveredPeriod})
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel
                    htmlFor="input-promo-months"
                    className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300"
                  >
                    Số tháng được ưu đãi
                  </FieldLabel>
                  <GlassInput
                    id="input-promo-months"
                    size="sm"
                    material="tinted"
                    className="w-32 bg-emerald-50/80 text-emerald-950 ring-1 ring-emerald-400/60 dark:bg-emerald-950/60 dark:text-emerald-50 dark:ring-emerald-500/45"
                    inputClassName="font-mono font-bold tabular-nums text-emerald-950 dark:text-emerald-50"
                    type="text"
                    inputMode="numeric"
                    clearable={false}
                    end={<span className="text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">tháng</span>}
                    value={promoMonthsText}
                    onValueChange={(raw) => {
                      const digits = raw.replace(/[^\d]/g, '')
                      setPromoMonthsText(digits)
                      if (!digits) return
                      updatePromoMonths(Number(digits))
                    }}
                    onBlur={() => setPromoMonthsText(String(clampedPromoMonths))}
                  />
                </div>

                <RangeSlider
                  label=""
                  showValue={false}
                  size="sm"
                  color={isDark ? '#10b981' : '#059669'}
                  theme={sliderTheme}
                  min={1}
                  max={maxTermMonths}
                  step={1}
                  value={clampedPromoMonths}
                  onChange={(val) => updatePromoMonths(val)}
                />

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {PROMO_MONTH_PRESETS.filter((m) => m <= maxTermMonths).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updatePromoMonths(m)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                        clampedPromoMonths === m
                          ? 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-slate-950'
                          : 'bg-slate-100 text-slate-800 ring-1 ring-slate-300/80 hover:bg-slate-200 dark:bg-[#132334] dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-800'
                      }`}
                    >
                      {m} tháng
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Multi-Stage Rate Timeline Summary (whenever there are 2+ stages) */}
      {result.rateStages.length > 1 && (
        <div
          data-rate-timeline
          className="space-y-1.5 rounded-xl border border-slate-300/80 bg-white px-3 py-2.5 text-[11px] tabular-nums dark:border-slate-700 dark:bg-[#0b1622]"
        >
          <p className="text-[10.5px] font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
            Lộ trình lãi suất thực trả ({result.rateStages.length} giai đoạn)
          </p>
          <ul className="space-y-1">
            {result.rateStages.map((stage) => (
              <li
                key={`${stage.fromMonth}-${stage.toMonth}-${stage.isSplit ? 's' : 'u'}`}
                className="flex flex-wrap items-center justify-between gap-1.5"
              >
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {stage.fromMonth === stage.toMonth
                    ? `Kỳ ${stage.fromMonth}`
                    : `Kỳ ${stage.fromMonth}–${stage.toMonth}`}{' '}
                  <span
                    className={`ml-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      stage.isSplit
                        ? 'bg-sky-600/15 text-sky-900 dark:bg-sky-400/20 dark:text-sky-200'
                        : stage.isFloating
                          ? 'bg-amber-600/15 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200'
                          : 'bg-teal-700/12 text-teal-900 dark:bg-teal-400/20 dark:text-teal-200'
                    }`}
                  >
                    {stage.isSplit
                      ? 'Chuyển tiếp theo ngày'
                      : `${stage.isFloating ? 'Thả nổi' : 'Cố định'}${stage.isPreferential ? ' + Ưu đãi' : ''}`}
                  </span>
                </span>
                <span className="font-mono font-bold text-slate-950 dark:text-white">
                  {stage.isSplit ? (
                    <span className="text-sky-900 dark:text-sky-300">
                      TB {formatRate(stage.payableRate)}
                    </span>
                  ) : stage.isPreferential ? (
                    <>
                      <span className="text-slate-500 dark:text-slate-400">
                        {formatRate(stage.baseRate)}−{formatRate(stage.preferentialRate)}=
                      </span>{' '}
                      <span className={stage.isFloating ? 'text-amber-800 dark:text-amber-300' : 'text-teal-800 dark:text-teal-300'}>
                        {formatRate(stage.payableRate)}
                      </span>
                    </>
                  ) : (
                    <span className={stage.isFloating ? 'text-amber-800 dark:text-amber-300' : 'text-slate-900 dark:text-white'}>
                      {formatRate(stage.payableRate)}/năm
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {result.floatingStartMonth !== null && result.firstFloatingPayment !== null && (
            <p className="border-t border-slate-200 pt-1.5 font-semibold text-amber-900 dark:border-slate-700/80 dark:text-amber-300">
              Từ kỳ {result.floatingStartMonth} (thả nổi) trả:{' '}
              <strong className="font-mono font-bold">{formatVND(result.firstFloatingPayment)}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
