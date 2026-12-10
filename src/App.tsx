import {
  Analytics01Icon,
  BookmarkAdd01Icon,
  Bookmark02Icon,
  Delete02Icon,
  Download04Icon,
  HelpCircleIcon,
  Moon02Icon,
  RotateLeft01Icon,
  SmartPhone01Icon,
  Sun03Icon,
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
import { useTheme } from '@/hooks/useTheme'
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
  const { isDark, toggleTheme } = useTheme()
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
  const controlTheme = isDark ? 'dark' : 'light'

  return (
    <div className="pwa-safe-top pwa-safe-bottom grid min-h-dvh grid-rows-[auto_minmax(0,1fr)] bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:h-dvh lg:overflow-hidden">
      {/* Top Toolbar: single consistent 40px (md) glass control row */}
      <header className="relative z-20 border-b border-slate-300/80 bg-white/95 px-3 py-2.5 backdrop-blur-md sm:px-5 dark:border-slate-700/80 dark:bg-[#0e1b28]/95">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
          {/* App Brand + Offline PWA Status (plain element, never GlassBadge) */}
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
              alt=""
              width={36}
              height={36}
              className="size-9 rounded-xl border border-slate-300 object-cover shadow-xs dark:border-slate-600"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-950 sm:text-base dark:text-white">
                  Lãi Suất
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/80 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOnline ? (offlineReady ? 'bg-emerald-500' : 'bg-teal-500') : 'bg-amber-500'
                    }`}
                  />
                  {!isOnline ? 'Ngoại tuyến' : offlineReady ? 'Sẵn sàng offline' : 'PWA'}
                </span>
              </div>
              <p className="hidden text-[11px] font-medium text-slate-600 sm:block dark:text-slate-300">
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

          {/* Trailing Actions: Light/Dark Theme Switcher + Help Popover + Grouped Actions + Optional PWA Install */}
          <div className="order-2 flex items-center gap-2 md:order-3">
            <GlassButton
              id="btn-theme-toggle"
              size="md"
              material="tinted"
              className="bg-slate-100 text-slate-900 ring-1 ring-slate-300/80 dark:bg-slate-800 dark:text-amber-200 dark:ring-slate-600"
              icon={<HugeiconsIcon icon={isDark ? Sun03Icon : Moon02Icon} />}
              iconPosition="start"
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              onClick={toggleTheme}
            >
              <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
            </GlassButton>

            <GlassPopover>
              <GlassPopoverTrigger
                aria-label="Giải thích công thức tính lãi"
                className="h-10 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                <HugeiconsIcon icon={HelpCircleIcon} />
                <span className="hidden sm:inline">Công thức</span>
              </GlassPopoverTrigger>
              <GlassPopoverContent over="edge" side="bottom" align="end" className="w-80 rounded-[24px] p-4">
                <GlassPopoverTitle className="text-sm font-bold">
                  Công thức tính dư nợ &amp; 3 cột lãi suất
                </GlassPopoverTitle>
                <GlassPopoverDescription className="mt-1 text-xs leading-relaxed">
                  <strong>Lãi suất phải trả</strong> = Lãi suất cố định − Lãi suất được ưu đãi.
                </GlassPopoverDescription>
                <div className="mt-2.5 space-y-2 text-xs leading-relaxed">
                  <div className="rounded-xl bg-black/8 p-2.5 dark:bg-white/10">
                    <p className="font-bold">1. Kỳ đầu tiên (theo ngày thực tế)</p>
                    <p className="mt-0.5 opacity-90">
                      Lãi kỳ 1 = <strong>Dư nợ</strong> × LS phải trả × (<strong>Số ngày từ ngày giải ngân đợt 1 đến ngày định kỳ</strong> / 365).
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/8 p-2.5 dark:bg-white/10">
                    <p className="font-bold">2. Dư nợ giảm dần (từ kỳ 2)</p>
                    <p className="mt-0.5 opacity-90">
                      Tiền lãi mỗi tháng = <strong>Dư nợ đầu kỳ</strong> × (LS phải trả / 12). Dư nợ giảm dần sau mỗi kỳ nên tiền lãi giảm theo.
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/8 p-2.5 dark:bg-white/10">
                    <p className="font-bold">3. Dư nợ gốc (Lãi phẳng)</p>
                    <p className="mt-0.5 opacity-90">
                      Tiền lãi tính cố định trên <strong>Số tiền vay ban đầu</strong> × (LS phải trả / 12).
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

            <GlassButtonGroup
              aria-label="Công cụ khoản vay"
              size="md"
              className="bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
            >
              <GlassButtonGroupItem aria-label="Lưu phương án vay" onClick={openSaveDialog}>
                <HugeiconsIcon icon={BookmarkAdd01Icon} />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem aria-label="Xuất lịch trả nợ CSV" onClick={handleExportCsv}>
                <HugeiconsIcon icon={Download04Icon} />
              </GlassButtonGroupItem>
              <GlassButtonGroupSeparator />
              <GlassButtonGroupItem aria-label="Đặt lại thông số mặc định" onClick={handleReset}>
                <HugeiconsIcon icon={RotateLeft01Icon} />
              </GlassButtonGroupItem>
            </GlassButtonGroup>

            {canInstall && (
              <GlassButton
                size="md"
                material="tinted"
                className="bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950"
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
        <aside className="panel-scroll flex flex-col gap-3 rounded-[26px] border border-slate-300/80 bg-white p-3.5 shadow-sm lg:min-h-0 lg:overflow-auto dark:border-slate-700/80 dark:bg-[#0e1b28]">
          {/* Principal Input + Slider */}
          <div className="space-y-2.5 rounded-2xl border border-slate-300/80 bg-slate-100/90 p-3.5 dark:border-slate-700/80 dark:bg-[#132334]">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="input-principal"
                className="text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-100"
              >
                Số tiền vay
              </label>
              <span className="font-mono text-xs font-bold tabular-nums text-teal-800 dark:text-teal-300">
                {formatVNDCompact(input.principal)}
              </span>
            </div>

            <Field name="principal">
              <GlassInput
                id="input-principal"
                size="md"
                material="tinted"
                className="w-full bg-white text-slate-950 ring-1 ring-slate-300/90 dark:bg-[#0b1622] dark:text-white dark:ring-slate-600/80"
                inputClassName="font-mono text-base font-bold tabular-nums text-slate-950 dark:text-white"
                type="text"
                inputMode="numeric"
                clearable={false}
                end={<span className="text-xs font-bold text-slate-600 dark:text-slate-300">VND</span>}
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
              color={isDark ? '#14b8a6' : '#0f766e'}
              theme={controlTheme}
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
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                    input.principal === item.value
                      ? 'bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950'
                      : 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-200/70 dark:bg-[#0b1622] dark:text-slate-200 dark:ring-slate-600 dark:hover:bg-slate-800'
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
            isDark={isDark}
            onChange={patchInput}
          />

          {/* First Disbursement Date & Monthly Recurring Due Day */}
          <div className="space-y-3 rounded-2xl border border-slate-300/80 bg-slate-100/90 p-3.5 dark:border-slate-700/80 dark:bg-[#132334]">
            <div>
              <h2 className="text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-100">
                Giải ngân đợt 1 &amp; Ngày trả định kỳ
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Kỳ đầu tiên tính lãi theo số ngày thực tế đến ngày định kỳ hàng tháng
              </p>
            </div>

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
                    if (val) patchInput({ disbursementDate: val })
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
                    patchInput({ monthlyDueDay: Math.max(1, Math.min(31, Math.round(num))) })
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
                  onClick={() => patchInput({ monthlyDueDay: day })}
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
                  onChange={(checked) => patchInput({ shiftFirstPeriodToNextMonth: checked })}
                />
              </div>
            )}
          </div>

          {/* Loan Term */}
          <div className="space-y-3 rounded-2xl border border-slate-300/80 bg-slate-100/90 p-3.5 dark:border-slate-700/80 dark:bg-[#132334]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-100">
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

            <Field name="term" className="flex flex-col gap-1.5">
              <FieldLabel className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                Số {termUnit === 'years' ? 'năm' : 'tháng'} vay
              </FieldLabel>
              <GlassInput
                id="input-term"
                size="md"
                material="tinted"
                className="w-full bg-white text-slate-950 ring-1 ring-slate-300/90 dark:bg-[#0b1622] dark:text-white dark:ring-slate-600/80"
                inputClassName="font-mono font-bold tabular-nums text-slate-950 dark:text-white"
                type="number"
                min={1}
                max={termUnit === 'years' ? 40 : 480}
                clearable={false}
                end={
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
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

            <RangeSlider
              label=""
              showValue={false}
              size="sm"
              color={isDark ? '#38bdf8' : '#0284c7'}
              theme={controlTheme}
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

            <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-300">
              <span>Tổng cộng: {input.termMonths} kỳ thanh toán</span>
              <span>{(input.termMonths / 12).toFixed(1).replace(/\.0$/, '')} năm</span>
            </div>
          </div>

          {/* Reducing balance repayment mode toggle (Equal Principal vs EMI) */}
          {input.method === 'reducing' && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-300/80 bg-slate-100/90 px-3.5 py-3 dark:border-slate-700/80 dark:bg-[#132334]">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Trả góp đều hàng tháng (EMI)
                </p>
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {input.reducingVariant === 'emi'
                    ? 'Tổng gốc + lãi cố định mỗi tháng trong cùng mức lãi suất'
                    : 'Đang dùng gốc đều hàng tháng, tiền lãi giảm dần từng kỳ'}
                </p>
              </div>
              <Switch
                label=""
                aria-label="Chuyển sang trả góp đều hàng tháng EMI"
                size="sm"
                color={isDark ? '#38bdf8' : '#0284c7'}
                theme={controlTheme}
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
            <div className="space-y-2 rounded-2xl border border-slate-300/80 bg-slate-100/90 p-3.5 dark:border-slate-700/80 dark:bg-[#132334]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-100">
                  <HugeiconsIcon icon={Bookmark02Icon} className="size-3.5 text-teal-700 dark:text-teal-300" />
                  Phương án đã lưu ({scenarios.length})
                </span>
              </div>
              <ul className="space-y-1.5">
                {scenarios.map((scenario) => (
                  <li
                    key={scenario.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-300/75 bg-white px-3 py-2 text-xs transition-colors hover:border-teal-600/50 dark:border-slate-700 dark:bg-[#0b1622] dark:hover:border-teal-400/50"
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
                      <p className="truncate font-bold text-slate-950 dark:text-white">{scenario.name}</p>
                      <p className="mt-0.5 truncate text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-300">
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
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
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
          <HeroSummaryStage input={input} result={result} isDark={isDark} />

          {/* Method diff insight + view switcher row (consistent 40px md controls) */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-300/80 bg-white px-4 py-2.5 shadow-xs dark:border-slate-700/80 dark:bg-[#0e1b28]">
            <div className="min-w-0 flex-1 text-xs font-medium text-slate-700 tabular-nums dark:text-slate-200">
              {result.comparison.interestDifference > 0 ? (
                <span>
                  <strong className="font-bold text-teal-900 dark:text-teal-300">Dư nợ giảm dần</strong> tiết kiệm{' '}
                  <strong className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                    {formatVND(result.comparison.interestDifference)}
                  </strong>{' '}
                  tiền lãi so với tính theo dư nợ gốc.
                </span>
              ) : result.comparison.interestDifference < 0 ? (
                <span>
                  Tính theo <strong className="font-bold text-amber-900 dark:text-amber-300">Dư nợ gốc</strong> phát
                  sinh thêm{' '}
                  <strong className="font-mono font-bold text-amber-900 dark:text-amber-300">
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
              isDark={isDark}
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
              className="-mx-2 h-12 rounded-full bg-current/10 px-5 text-sm outline-none placeholder:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e]"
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
