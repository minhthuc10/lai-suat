import { Field, FieldLabel } from '@ui-sdk/react/field'
import { useEffect, useState } from 'react'

import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { formatRate, formatVND, type LoanInput } from '@/lib/loan-calculator'

interface RateInputSectionProps {
  input: LoanInput
  totalInterestSaved: number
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

export function RateInputSection({ input, totalInterestSaved, isDark, onChange }: RateInputSectionProps) {
  const [fixedText, setFixedText] = useState(() => toRateText(input.fixedRate))
  const [prefText, setPrefText] = useState(() => toRateText(input.preferentialRate))
  const [payableText, setPayableText] = useState(() => toRateText(input.payableRate))

  // Sync local text when external preset/reset updates input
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input.fixedRate, input.preferentialRate, input.payableRate])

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

  const maxPromoMonths = Math.max(1, input.termMonths)
  const clampedPromoMonths = Math.min(input.preferentialMonths, maxPromoMonths)
  const sliderTheme = isDark ? 'dark' : 'light'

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
        {totalInterestSaved > 0 && (
          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
            Tiết kiệm <strong className="font-mono font-bold">{formatVND(totalInterestSaved)}</strong>
          </span>
        )}
      </div>

      {/* Preferential period toggle */}
      <div className="border-t border-slate-300/70 pt-3 dark:border-slate-700/80">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Áp dụng ưu đãi toàn kỳ vay</p>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {input.preferentialAllTerm
                ? `Hưởng mức ${formatRate(input.payableRate)}/năm trong cả ${input.termMonths} tháng`
                : `Ưu đãi ${clampedPromoMonths} tháng đầu, sau đó về ${formatRate(input.fixedRate)}/năm`}
            </p>
          </div>
          <Switch
            label=""
            aria-label="Áp dụng ưu đãi toàn kỳ vay"
            size="sm"
            color={isDark ? '#14b8a6' : '#0f766e'}
            theme={sliderTheme}
            checked={input.preferentialAllTerm}
            onChange={(checked) => onChange({ preferentialAllTerm: checked })}
          />
        </div>

        {!input.preferentialAllTerm && (
          <div className="mt-3 space-y-2 rounded-xl border border-slate-300/70 bg-white p-3 dark:border-slate-700/80 dark:bg-[#0b1622]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">Thời gian ưu đãi</span>
              <span className="font-mono font-bold tabular-nums text-teal-800 dark:text-teal-300">
                {clampedPromoMonths} / {input.termMonths} tháng
              </span>
            </div>
            <RangeSlider
              label=""
              showValue={false}
              size="sm"
              color={isDark ? '#14b8a6' : '#0f766e'}
              theme={sliderTheme}
              min={1}
              max={maxPromoMonths}
              step={1}
              value={clampedPromoMonths}
              onChange={(val) => onChange({ preferentialMonths: val })}
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[6, 12, 18, 24, 36]
                .filter((m) => m <= maxPromoMonths)
                .map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onChange({ preferentialMonths: m })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                      clampedPromoMonths === m
                        ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'bg-slate-200/80 text-slate-800 hover:bg-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {m} tháng
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
