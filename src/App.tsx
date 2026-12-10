import {
  Analytics01Icon,
  BookmarkAdd01Icon,
  Bookmark02Icon,
  Delete02Icon,
  Download04Icon,
  HelpCircleIcon,
  RotateLeft01Icon,
  SmartPhone01Icon,
  TableIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { HeroSummaryStage } from '@/components/HeroSummaryStage'
import { LoanCharts } from '@/components/LoanCharts'
import { RateInputSection } from '@/components/RateInputSection'
import { ScheduleTable } from '@/components/ScheduleTable'
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/liquid-glass/glass-button-group'
import {
  createDialogController,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover'
import { GlassSelect } from '@/components/liquid-glass/glass-select'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { usePwaInstall } from '@/hooks/usePwaInstall'
import {
  calculateLoan,
  DEFAULT_LOAN_INPUT,
  exportScheduleToCsv,
  formatRate,
  formatVND,
  formatVNDCompact,
  type LoanInput,
  type LoanMethod,
  type SavedScenario,
} from '@/lib/loan-calculator'

const STORAGE_INPUT_KEY = 'lai-suat:current-input:v1'
const STORAGE_SCENARIOS_KEY = 'lai-suat:saved-scenarios:v1'

interface LoanPreset {
  id: string
  label: string
  input: Partial<LoanInput>
}

const PRESETS: LoanPreset[] = [
  {
    id: 'home-1.5b',
    label: 'Vay mua nhà · 1,5 tỷ · 10 năm · Ưu đãi 3%',
    input: {
      principal: 1_500_000_000,
      termMonths: 120,
      method: 'reducing',
      reducingVariant: 'equal-principal',
      fixedRate: 10.5,
      preferentialRate: 3.0,
      payableRate: 7.5,
      preferentialAllTerm: true,
    },
  },
  {
    id: 'apartment-2.5b',
    label: 'Căn hộ · 2,5 tỷ · 20 năm · Ưu đãi 24 tháng',
    input: {
      principal: 2_500_000_000,
      termMonths: 240,
      method: 'reducing',
      reducingVariant: 'equal-principal',
      fixedRate: 11.0,
      preferentialRate: 4.5,
      payableRate: 6.5,
      preferentialAllTerm: false,
      preferentialMonths: 24,
    },
  },
  {
    id: 'car-600m',
    label: 'Vay mua ô tô · 600 triệu · 5 năm',
    input: {
      principal: 600_000_000,
      termMonths: 60,
      method: 'reducing',
      reducingVariant: 'emi',
      fixedRate: 9.8,
      preferentialRate: 2.3,
      payableRate: 7.5,
      preferentialAllTerm: false,
      preferentialMonths: 12,
    },
  },
  {
    id: 'consumer-150m',
    label: 'Tiêu dùng dư nợ gốc · 150 triệu · 24 tháng',
    input: {
      principal: 150_000_000,
      termMonths: 24,
      method: 'flat',
      fixedRate: 14.0,
      preferentialRate: 2.0,
      payableRate: 12.0,
      preferentialAllTerm: true,
    },
  },
]

const QUICK_AMOUNTS = [
  { label: '300 triệu', value: 300_000_000 },
  { label: '500 triệu', value: 500_000_000 },
  { label: '1 tỷ', value: 1_000_000_000 },
  { label: '2 tỷ', value: 2_000_000_000 },
  { label: '3 tỷ', value: 3_000_000_000 },
]

function loadStoredInput(): LoanInput {
  if (typeof window === 'undefined') return DEFAULT_LOAN_INPUT
  try {
    const raw = window.localStorage.getItem(STORAGE_INPUT_KEY)
    if (!raw) return DEFAULT_LOAN_INPUT
    const parsed = JSON.parse(raw) as Partial<LoanInput>
    return { ...DEFAULT_LOAN_INPUT, ...parsed }
  } catch {
    return DEFAULT_LOAN_INPUT
  }
}

function loadSavedScenarios(): SavedScenario[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_SCENARIOS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as SavedScenario[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function formatPrincipalDigits(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '0'
  return Math.round(amount).toLocaleString('vi-VN')
}

function parsePrincipalDigits(text: string): number {
  const digits = text.replace(/[^\d]/g, '')
  if (!digits) return 0
  return Math.min(100_000_000_000, Number(digits))
}

export function App() {
  const [input, setInput] = useState<LoanInput>(loadStoredInput)
  const [principalText, setPrincipalText] = useState(() => formatPrincipalDigits(loadStoredInput().principal))
  const [termUnit, setTermUnit] = useState<'months' | 'years'>(() =>
    loadStoredInput().termMonths % 12 === 0 && loadStoredInput().termMonths >= 24 ? 'years' : 'months',
  )
  const [rightTab, setRightTab] = useState<'schedule' | 'charts'>('schedule')
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null)
  const [scenarios, setScenarios] = useState<SavedScenario[]>(loadSavedScenarios)
  const [saveDialog] = useState(() => createDialogController())
  const [scenarioDraftName, setScenarioDraftName] = useState('')

  const { canInstall, isOnline, offlineReady, promptInstall } = usePwaInstall()

  const result = useMemo(() => calculateLoan(input), [input])

  // Persist current parameters offline
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_INPUT_KEY, JSON.stringify(input))
    } catch {
      // Ignore storage quota errors
    }
  }, [input])

  // Persist saved scenarios offline
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(scenarios))
    } catch {
      // Ignore storage quota errors
    }
  }, [scenarios])

  const patchInput = useCallback((patch: Partial<LoanInput>) => {
    setSelectedPreset(null)
    setInput((prev) => {
      const next = { ...prev, ...patch }
      if (patch.principal !== undefined) {
        setPrincipalText(formatPrincipalDigits(patch.principal))
      }
      return next
    })
  }, [])

  const handlePrincipalInputChange = (raw: string) => {
    const parsed = parsePrincipalDigits(raw)
    setPrincipalText(raw.trim() === '' ? '' : formatPrincipalDigits(parsed))
    setSelectedPreset(null)
    setInput((prev) => ({ ...prev, principal: parsed }))
  }

  const handlePresetChange = (presetId: string | null) => {
    setSelectedPreset(presetId)
    if (!presetId) return
    const preset = PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    setInput((prev) => {
      const next = { ...prev, ...preset.input }
      setPrincipalText(formatPrincipalDigits(next.principal))
      return next
    })
    toast.info('Đã áp dụng gói vay mẫu', {
      description: preset.label,
    })
  }

  const handleReset = () => {
    const previous = input
    setInput(DEFAULT_LOAN_INPUT)
    setPrincipalText(formatPrincipalDigits(DEFAULT_LOAN_INPUT.principal))
    setSelectedPreset(null)
    toast('Đã đặt lại thông số mặc định', {
      description: '1,5 tỷ · 120 tháng · LS cố định 10,5% · Ưu đãi 3%',
      action: {
        label: 'Hoàn tác',
        onAction: () => {
          setInput(previous)
          setPrincipalText(formatPrincipalDigits(previous.principal))
        },
      },
    })
  }

  const handleExportCsv = () => {
    const csv = exportScheduleToCsv(input, result)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const methodSlug = input.method === 'reducing' ? 'du-no-giam-dan' : 'du-no-goc'
    a.href = url
    a.download = `lich-tra-no-${methodSlug}-${input.termMonths}th.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast.success('Đã xuất file CSV', {
      description: `${result.schedule.length} kỳ trả nợ kèm 3 cột lãi suất.`,
    })
  }

  const openSaveDialog = () => {
    const defaultLabel = `${formatVNDCompact(input.principal)} · ${input.termMonths}th · ${formatRate(
      input.payableRate,
    )}`
    setScenarioDraftName(defaultLabel)
    void saveDialog.open()
  }

  const handleSaveScenarioSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('scenarioName') ?? '').trim()
    if (!name) return
    const nextScenario: SavedScenario = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      createdAt: Date.now(),
      input: { ...input },
    }
    setScenarios((prev) => [nextScenario, ...prev].slice(0, 12))
    toast.success('Đã lưu phương án vay', {
      description: name,
    })
  }

  const handleDeleteScenario = (scenario: SavedScenario) => {
    setScenarios((prev) => prev.filter((item) => item.id !== scenario.id))
    toast('Đã xóa phương án đã lưu', {
      description: scenario.name,
      action: {
        label: 'Hoàn tác',
        onAction: () => {
          setScenarios((prev) => [scenario, ...prev])
        },
      },
    })
  }

  const sliderPrincipalMax = Math.max(5_000_000_000, Math.ceil(input.principal / 1_000_000_000) * 1_000_000_000)
  const termDisplayValue =
    termUnit === 'years' ? Math.max(1, Math.round(input.termMonths / 12)) : input.termMonths

  return (
    <div className="pwa-safe-top pwa-safe-bottom grid min-h-dvh grid-rows-[auto_minmax(0,1fr)] bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:h-dvh lg:overflow-hidden">
      {/* Top Toolbar: single consistent 40px (md) glass control row */}
      <header className="relative z-20 border-b border-slate-900/8 bg-white/80 px-3 py-2.5 backdrop-blur-md sm:px-5">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
          {/* App Brand + Offline PWA Status (plain element, never GlassBadge) */}
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
              alt=""
              width={36}
              height={36}
              className="size-9 rounded-xl border border-slate-900/10 object-cover shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-950 sm:text-base">
                  Lãi Suất
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOnline ? (offlineReady ? 'bg-emerald-500' : 'bg-teal-500') : 'bg-amber-500'
                    }`}
                  />
                  {!isOnline ? 'Ngoại tuyến' : offlineReady ? 'Sẵn sàng offline' : 'PWA'}
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Tính dư nợ, lãi suất ưu đãi &amp; lịch trả góp hàng tháng
              </p>
            </div>
          </div>

          {/* Center Primary Mode Switch: Reducing Balance vs Original Principal */}
          <div className="order-3 flex w-full justify-center md:order-2 md:w-auto">
            <GlassTabs
              aria-label="Phương thức tính lãi"
              size="md"
              value={input.method}
              onValueChange={(val) => patchInput({ method: val as LoanMethod })}
              options={[
                { value: 'reducing', label: 'Dư nợ giảm dần' },
                { value: 'flat', label: 'Dư nợ gốc' },
              ]}
            />
          </div>

          {/* Trailing Actions: Help Popover + Grouped Actions + Optional PWA Install */}
          <div className="order-2 flex items-center gap-2 md:order-3">
            <GlassPopover>
              <GlassPopoverTrigger
                aria-label="Giải thích công thức tính lãi"
                className="h-10 px-3 text-xs font-medium text-slate-800"
              >
                <HugeiconsIcon icon={HelpCircleIcon} />
                <span className="hidden sm:inline">Công thức</span>
              </GlassPopoverTrigger>
              <GlassPopoverContent over="edge" side="bottom" align="end" className="w-80 rounded-[24px] p-4">
                <GlassPopoverTitle className="text-sm font-semibold">
                  Công thức tính dư nợ &amp; 3 cột lãi suất
                </GlassPopoverTitle>
                <GlassPopoverDescription className="mt-1 text-xs leading-relaxed">
                  <strong>Lãi suất phải trả</strong> = Lãi suất cố định − Lãi suất được ưu đãi.
                </GlassPopoverDescription>
                <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-700">
                  <div className="rounded-xl bg-black/5 p-2.5">
                    <p className="font-semibold text-slate-900">1. Dư nợ giảm dần</p>
                    <p className="mt-0.5">
                      Tiền lãi mỗi tháng = <strong>Dư nợ đầu kỳ</strong> × (LS phải trả / 12). Dư nợ giảm dần sau mỗi kỳ nên tiền lãi giảm theo.
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/5 p-2.5">
                    <p className="font-semibold text-slate-900">2. Dư nợ gốc (Lãi phẳng)</p>
                    <p className="mt-0.5">
                      Tiền lãi mỗi tháng = <strong>Số tiền vay ban đầu</strong> × (LS phải trả / 12), giữ cố định trong suốt thời gian hưởng cùng một mức lãi suất.
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <GlassPopoverClose variant="solid" className="px-4 text-xs">
                    Đã hiểu
                  </GlassPopoverClose>
                </div>
              </GlassPopoverContent>
            </GlassPopover>

            <GlassButtonGroup aria-label="Công cụ khoản vay" size="md">
              <GlassButtonGroupItem
                aria-label="Lưu phương án vay"
                onClick={openSaveDialog}
              >
                <HugeiconsIcon icon={BookmarkAdd01Icon} />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem
                aria-label="Xuất lịch trả nợ CSV"
                onClick={handleExportCsv}
              >
                <HugeiconsIcon icon={Download04Icon} />
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem
                aria-label="Đặt lại thông số mặc định"
                onClick={handleReset}
              >
                <HugeiconsIcon icon={RotateLeft01Icon} />
              </GlassButtonGroupItem>
            </GlassButtonGroup>

            {canInstall && (
              <GlassButton
                size="md"
                material="tinted"
                className="bg-teal-700 text-white"
                icon={<HugeiconsIcon icon={SmartPhone01Icon} />}
                iconPosition="start"
                onClick={() => {
                  void promptInstall()
                }}
              >
                Cài PWA
              </GlassButton>
            )}
          </div>
        </div>
      </header>

      {/* Main Responsive Split Workspace */}
      <main className="mx-auto grid w-full max-w-[1600px] min-h-0 grid-cols-1 gap-3 p-3 sm:p-4 lg:grid-cols-[430px_minmax(0,1fr)]">
        {/* Left Panel: Loan Inputs & 3-Column Interest Rate Controls */}
        <aside className="panel-scroll flex flex-col gap-3 rounded-[26px] border border-slate-900/8 bg-white/92 p-3.5 shadow-xs lg:min-h-0 lg:overflow-auto">
          {/* Principal Input + Slider */}
          <div className="space-y-2.5 rounded-2xl border border-slate-900/8 bg-slate-50/90 p-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="input-principal" className="text-xs font-semibold tracking-wider text-slate-800 uppercase">
                Số tiền vay
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-teal-800">
                {formatVNDCompact(input.principal)}
              </span>
            </div>

            <Field name="principal">
              <GlassInput
                id="input-principal"
                size="md"
                material="tinted"
                className="w-full bg-white text-slate-950"
                inputClassName="font-mono text-base font-semibold tabular-nums"
                type="text"
                inputMode="numeric"
                clearable={false}
                end={<span className="text-xs font-semibold text-slate-400">VND</span>}
                value={principalText}
                onValueChange={handlePrincipalInputChange}
                placeholder="1.500.000.000"
                aria-label="Số tiền vay bằng VND"
              />
            </Field>

            <RangeSlider
              label=""
              showValue={false}
              size="sm"
              color="#0f766e"
              min={50_000_000}
              max={sliderPrincipalMax}
              step={50_000_000}
              value={Math.min(sliderPrincipalMax, Math.max(50_000_000, input.principal))}
              onChange={(val) => patchInput({ principal: val })}
            />

            <div className="flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => patchInput({ principal: item.value })}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                    input.principal === item.value
                      ? 'bg-teal-700 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-900/8 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Column Interest Rate Section (Fixed, Preferential, Payable) — prominent above the fold */}
          <RateInputSection
            input={input}
            totalInterestSaved={result.totalInterestSaved}
            onChange={patchInput}
          />

          {/* Loan Term + Start Month */}
          <div className="space-y-3 rounded-2xl border border-slate-900/8 bg-slate-50/90 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wider text-slate-800 uppercase">
                Thời hạn vay
              </span>
              <GlassTabs
                aria-label="Đơn vị thời hạn vay"
                size="sm"
                value={termUnit}
                onValueChange={(v) => setTermUnit(v as 'months' | 'years')}
                options={[
                  { value: 'months', label: 'Tháng' },
                  { value: 'years', label: 'Năm' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Field name="term" className="flex flex-col gap-1.5">
                <FieldLabel className="text-[11px] font-semibold text-slate-600">
                  Số {termUnit === 'years' ? 'năm' : 'tháng'} vay
                </FieldLabel>
                <GlassInput
                  id="input-term"
                  size="md"
                  material="tinted"
                  className="w-full bg-white text-slate-950"
                  inputClassName="font-mono font-semibold tabular-nums"
                  type="number"
                  min={1}
                  max={termUnit === 'years' ? 40 : 480}
                  clearable={false}
                  end={
                    <span className="text-[11px] font-medium text-slate-400">
                      {termUnit === 'years' ? 'năm' : 'tháng'}
                    </span>
                  }
                  value={String(termDisplayValue)}
                  onValueChange={(raw) => {
                    const num = Number(raw)
                    if (!Number.isFinite(num) || num < 1) return
                    const months = termUnit === 'years' ? Math.round(num * 12) : Math.round(num)
                    patchInput({ termMonths: Math.max(1, Math.min(480, months)) })
                  }}
                />
              </Field>

              <Field name="startMonth" className="flex flex-col gap-1.5">
                <FieldLabel className="text-[11px] font-semibold text-slate-600">
                  Kỳ trả đầu tiên
                </FieldLabel>
                <GlassInput
                  id="input-start-month"
                  size="md"
                  material="tinted"
                  className="w-full bg-white text-slate-950"
                  inputClassName="font-mono text-xs font-medium tabular-nums"
                  type="month"
                  clearable={false}
                  value={input.startMonth}
                  onValueChange={(val) => {
                    if (val) patchInput({ startMonth: val })
                  }}
                />
              </Field>
            </div>

            <RangeSlider
              label=""
              showValue={false}
              size="sm"
              color="#0284c7"
              min={termUnit === 'years' ? 1 : 6}
              max={termUnit === 'years' ? 30 : 360}
              step={termUnit === 'years' ? 1 : 6}
              value={Math.min(
                termUnit === 'years' ? 30 : 360,
                Math.max(termUnit === 'years' ? 1 : 6, termDisplayValue),
              )}
              onChange={(val) =>
                patchInput({ termMonths: termUnit === 'years' ? val * 12 : val })
              }
            />

            <div className="flex items-center justify-between text-[11px] tabular-nums text-slate-500">
              <span>Tổng cộng: {input.termMonths} kỳ thanh toán</span>
              <span>{(input.termMonths / 12).toFixed(1).replace(/\.0$/, '')} năm</span>
            </div>
          </div>

          {/* Reducing balance repayment mode toggle (Equal Principal vs EMI) */}
          {input.method === 'reducing' && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-900/8 bg-slate-50/90 px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800">
                  Trả góp đều hàng tháng (EMI)
                </p>
                <p className="text-[11px] text-slate-500">
                  {input.reducingVariant === 'emi'
                    ? 'Tổng gốc + lãi cố định mỗi tháng trong cùng mức lãi suất'
                    : 'Đang dùng gốc đều hàng tháng, tiền lãi giảm dần từng kỳ'}
                </p>
              </div>
              <Switch
                label=""
                aria-label="Chuyển sang trả góp đều hàng tháng EMI"
                size="sm"
                color="#0284c7"
                checked={input.reducingVariant === 'emi'}
                onChange={(checked) =>
                  patchInput({ reducingVariant: checked ? 'emi' : 'equal-principal' })
                }
              />
            </div>
          )}

          {/* Quick Presets */}
          <div className="space-y-1.5">
            <GlassSelect
              label="Chọn nhanh gói vay mẫu"
              placeholder="Gói vay nhà, ô tô, tiêu dùng…"
              className="w-full"
              value={selectedPreset}
              onValueChange={handlePresetChange}
              options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            />
          </div>

          {/* Saved Offline Scenarios */}
          {scenarios.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-slate-900/8 bg-slate-50/90 p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-800 uppercase">
                  <HugeiconsIcon icon={Bookmark02Icon} className="size-3.5 text-teal-700" />
                  Phương án đã lưu ({scenarios.length})
                </span>
              </div>
              <ul className="space-y-1.5">
                {scenarios.map((scenario) => (
                  <li
                    key={scenario.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/6 bg-white px-3 py-2 text-xs transition-colors hover:border-teal-700/30"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setInput(scenario.input)
                        setPrincipalText(formatPrincipalDigits(scenario.input.principal))
                        setSelectedPreset(null)
                        toast.info('Đã mở phương án vay', { description: scenario.name })
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-semibold text-slate-900">{scenario.name}</p>
                      <p className="mt-0.5 truncate text-[11px] tabular-nums text-slate-500">
                        {scenario.input.method === 'reducing' ? 'Dư nợ giảm dần' : 'Dư nợ gốc'} · Cố định{' '}
                        {formatRate(scenario.input.fixedRate)} · Ưu đãi{' '}
                        {formatRate(scenario.input.preferentialRate)} · Trả{' '}
                        {formatRate(scenario.input.payableRate)}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Xóa phương án ${scenario.name}`}
                      onClick={() => handleDeleteScenario(scenario)}
                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* Right Panel: Hero Liquid Glass Summary + Tabs for Schedule Table & Interactive Charts */}
        <section className="panel-scroll flex flex-col gap-3 lg:min-h-0 lg:overflow-auto">
          <HeroSummaryStage input={input} result={result} />

          {/* Method diff insight + view switcher row (consistent 40px md controls) */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-900/8 bg-white px-4 py-2.5">
            <div className="min-w-0 flex-1 text-xs text-slate-600 tabular-nums">
              {result.comparison.interestDifference > 0 ? (
                <span>
                  <strong className="font-semibold text-teal-800">Dư nợ giảm dần</strong> tiết kiệm{' '}
                  <strong className="font-mono font-semibold text-emerald-700">
                    {formatVND(result.comparison.interestDifference)}
                  </strong>{' '}
                  tiền lãi so với tính theo dư nợ gốc.
                </span>
              ) : result.comparison.interestDifference < 0 ? (
                <span>
                  Tính theo <strong className="font-semibold text-amber-800">Dư nợ gốc</strong> phát sinh thêm{' '}
                  <strong className="font-mono font-semibold text-amber-800">
                    {formatVND(Math.abs(result.comparison.interestDifference))}
                  </strong>{' '}
                  tiền lãi so với dư nợ giảm dần.
                </span>
              ) : (
                <span>Hai phương thức có tổng tiền lãi tương đương ở mức lãi suất hiện tại.</span>
              )}
            </div>

            <GlassTabs
              aria-label="Chế độ hiển thị kết quả"
              size="md"
              value={rightTab}
              onValueChange={(v) => setRightTab(v as 'schedule' | 'charts')}
              options={[
                {
                  value: 'schedule',
                  label: 'Lịch trả nợ',
                  icon: <HugeiconsIcon icon={TableIcon} />,
                },
                {
                  value: 'charts',
                  label: 'Biểu đồ & So sánh',
                  icon: <HugeiconsIcon icon={Analytics01Icon} />,
                },
              ]}
            />
          </div>

          {/* Primary Content View */}
          {rightTab === 'schedule' ? (
            <ScheduleTable result={result} />
          ) : (
            <LoanCharts
              input={input}
              result={result}
              onSwitchMethod={(method) => patchInput({ method })}
            />
          )}
        </section>
      </main>

      {/* Save Scenario Dialog (Apple HIG layout via GlassDialog) */}
      <GlassDialog controller={saveDialog}>
        <GlassDialogContent>
          <GlassDialogTitle>Lưu phương án vay</GlassDialogTitle>
          <GlassDialogDescription>
            Phương án được lưu trên thiết bị để bạn mở lại và so sánh ngay cả khi ngoại tuyến.
          </GlassDialogDescription>
          <form method="dialog" className="mt-3 flex flex-col gap-4" onSubmit={handleSaveScenarioSubmit}>
            <input
              name="scenarioName"
              aria-label="Tên phương án vay"
              value={scenarioDraftName}
              onChange={(e) => setScenarioDraftName(e.target.value)}
              required
              autoComplete="off"
              placeholder="Ví dụ: Vay mua nhà Vietcombank 10 năm"
              className="-mx-2 h-12 rounded-full bg-current/8 px-5 text-sm outline-none placeholder:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e]"
            />
            <GlassDialogFooter>
              <GlassDialogClose>Hủy</GlassDialogClose>
              <GlassDialogClose type="submit" variant="solid">
                Lưu phương án
              </GlassDialogClose>
            </GlassDialogFooter>
          </form>
        </GlassDialogContent>
      </GlassDialog>

      {/* Global Liquid Glass Toaster */}
      <GlassToaster
        side="bottom"
        align="end"
        title="Thông báo"
        labels={{ less: 'Thu gọn', clear: 'Xóa tất cả' }}
      />
    </div>
  )
}

export default App
