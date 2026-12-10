export type LoanMethod = 'reducing' | 'flat'
export type ReducingVariant = 'equal-principal' | 'emi'

export interface LoanInput {
  /** Số tiền vay (VND) */
  principal: number
  /** Thời hạn vay (tháng) */
  termMonths: number
  /** Phương thức tính lãi: dư nợ giảm dần hoặc dư nợ gốc */
  method: LoanMethod
  /** Kiểu trả góp khi tính theo dư nợ giảm dần */
  reducingVariant: ReducingVariant
  /** Lãi suất cố định (%/năm) */
  fixedRate: number
  /** Lãi suất được ưu đãi / hỗ trợ giảm (%/năm) */
  preferentialRate: number
  /** Lãi suất mình phải trả thực tế (%/năm) */
  payableRate: number
  /** Áp dụng lãi suất ưu đãi cho toàn bộ kỳ hạn vay */
  preferentialAllTerm: boolean
  /** Số tháng được hưởng ưu đãi (khi preferentialAllTerm = false) */
  preferentialMonths: number
  /** Tháng bắt đầu trả nợ (YYYY-MM) */
  startMonth: string
}

export interface MonthlyScheduleRow {
  month: number
  dateLabel: string
  openingBalance: number
  fixedRate: number
  preferentialRate: number
  payableRate: number
  principalPayment: number
  interestPayment: number
  fixedInterestBaseline: number
  interestSaved: number
  totalPayment: number
  closingBalance: number
  cumulativePrincipal: number
  cumulativeInterest: number
  isPreferential: boolean
}

export interface MethodComparison {
  otherMethod: LoanMethod
  otherTotalInterest: number
  otherTotalPayable: number
  otherFirstMonthPayment: number
  /** Positive means current method saves this much compared to the other method */
  interestDifference: number
}

export interface LoanCalculationResult {
  schedule: MonthlyScheduleRow[]
  firstMonthPayment: number
  lastMonthPayment: number
  maxMonthlyPayment: number
  minMonthlyPayment: number
  averageMonthlyPayment: number
  totalPrincipal: number
  totalInterest: number
  totalFixedInterest: number
  totalInterestSaved: number
  totalPayable: number
  effectiveAnnualRate: number
  comparison: MethodComparison
}

export interface SavedScenario {
  id: string
  name: string
  createdAt: number
  input: LoanInput
}

function parseStartMonth(startMonth: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(startMonth)
  if (match) {
    const year = Number(match[1])
    const monthIndex = Math.max(0, Math.min(11, Number(match[2]) - 1))
    return { year, monthIndex }
  }
  const now = new Date()
  return { year: now.getFullYear(), monthIndex: now.getMonth() }
}

function formatMonthLabel(startYear: number, startMonthIndex: number, offset: number): string {
  const total = startYear * 12 + startMonthIndex + offset
  const year = Math.floor(total / 12)
  const month = (total % 12) + 1
  return `T${String(month).padStart(2, '0')}/${year}`
}

function calculatePmt(balance: number, monthlyRate: number, remainingMonths: number): number {
  if (remainingMonths <= 0) return 0
  if (monthlyRate <= 0) return balance / remainingMonths
  const factor = Math.pow(1 + monthlyRate, remainingMonths)
  return (balance * monthlyRate * factor) / (factor - 1)
}

function computeCoreSchedule(input: LoanInput): Omit<LoanCalculationResult, 'comparison'> {
  const principal = Math.max(0, Number.isFinite(input.principal) ? input.principal : 0)
  const termMonths = Math.max(1, Math.min(600, Math.round(Number.isFinite(input.termMonths) ? input.termMonths : 12)))
  const fixedRate = Math.max(0, Number.isFinite(input.fixedRate) ? input.fixedRate : 0)
  const payableRate = Math.max(0, Number.isFinite(input.payableRate) ? input.payableRate : 0)
  const preferentialRate = Math.max(0, Number.isFinite(input.preferentialRate) ? input.preferentialRate : 0)
  const activePreferentialMonths = input.preferentialAllTerm
    ? termMonths
    : Math.max(0, Math.min(termMonths, Math.round(input.preferentialMonths)))

  const { year: startYear, monthIndex: startMonthIndex } = parseStartMonth(input.startMonth)

  const schedule: MonthlyScheduleRow[] = []
  let balance = principal
  let cumulativePrincipal = 0
  let cumulativeInterest = 0
  let totalFixedInterest = 0

  let currentEmi = 0
  let lastEmiRate = -1

  for (let m = 1; m <= termMonths; m++) {
    const isPreferential = m <= activePreferentialMonths && (preferentialRate > 0 || payableRate !== fixedRate)
    const rowFixedRate = fixedRate
    const rowPayableRate = m <= activePreferentialMonths ? payableRate : fixedRate
    const rowPreferentialRate = m <= activePreferentialMonths ? preferentialRate : 0

    const monthlyPayableRate = rowPayableRate / 100 / 12
    const monthlyFixedRate = rowFixedRate / 100 / 12

    const openingBalance = balance
    const interestBase = input.method === 'reducing' ? openingBalance : principal

    const interestPayment = interestBase * monthlyPayableRate
    const fixedInterestBaseline = interestBase * monthlyFixedRate
    const interestSaved = Math.max(0, fixedInterestBaseline - interestPayment)

    let principalPayment: number
    if (m === termMonths) {
      principalPayment = openingBalance
    } else if (input.method === 'reducing' && input.reducingVariant === 'emi') {
      const remainingMonths = termMonths - m + 1
      if (rowPayableRate !== lastEmiRate || m === 1) {
        currentEmi = calculatePmt(openingBalance, monthlyPayableRate, remainingMonths)
        lastEmiRate = rowPayableRate
      }
      principalPayment = Math.min(openingBalance, Math.max(0, currentEmi - interestPayment))
    } else {
      principalPayment = principal / termMonths
    }

    const totalPayment = principalPayment + interestPayment
    const closingBalance = Math.max(0, openingBalance - principalPayment)

    balance = closingBalance
    cumulativePrincipal += principalPayment
    cumulativeInterest += interestPayment
    totalFixedInterest += fixedInterestBaseline

    schedule.push({
      month: m,
      dateLabel: formatMonthLabel(startYear, startMonthIndex, m - 1),
      openingBalance,
      fixedRate: rowFixedRate,
      preferentialRate: rowPreferentialRate,
      payableRate: rowPayableRate,
      principalPayment,
      interestPayment,
      fixedInterestBaseline,
      interestSaved,
      totalPayment,
      closingBalance,
      cumulativePrincipal,
      cumulativeInterest,
      isPreferential,
    })
  }

  const totalInterest = cumulativeInterest
  const totalPayable = principal + totalInterest
  const totalInterestSaved = Math.max(0, totalFixedInterest - totalInterest)

  const payments = schedule.map((r) => r.totalPayment)
  const firstMonthPayment = payments[0] ?? 0
  const lastMonthPayment = payments[payments.length - 1] ?? 0
  const maxMonthlyPayment = payments.length > 0 ? Math.max(...payments) : 0
  const minMonthlyPayment = payments.length > 0 ? Math.min(...payments) : 0
  const averageMonthlyPayment = payments.length > 0 ? totalPayable / termMonths : 0
  const effectiveAnnualRate =
    principal > 0 && termMonths > 0 ? (totalInterest / principal / (termMonths / 12)) * 100 : 0

  return {
    schedule,
    firstMonthPayment,
    lastMonthPayment,
    maxMonthlyPayment,
    minMonthlyPayment,
    averageMonthlyPayment,
    totalPrincipal: principal,
    totalInterest,
    totalFixedInterest,
    totalInterestSaved,
    totalPayable,
    effectiveAnnualRate,
  }
}

export function calculateLoan(input: LoanInput): LoanCalculationResult {
  const current = computeCoreSchedule(input)
  const otherMethod: LoanMethod = input.method === 'reducing' ? 'flat' : 'reducing'
  const other = computeCoreSchedule({
    ...input,
    method: otherMethod,
  })

  return {
    ...current,
    comparison: {
      otherMethod,
      otherTotalInterest: other.totalInterest,
      otherTotalPayable: other.totalPayable,
      otherFirstMonthPayment: other.firstMonthPayment,
      interestDifference: other.totalInterest - current.totalInterest,
    },
  }
}

export function formatVND(amount: number): string {
  if (!Number.isFinite(amount)) return '0 ₫'
  return `${Math.round(amount).toLocaleString('vi-VN')} ₫`
}

export function formatVNDCompact(amount: number): string {
  if (!Number.isFinite(amount)) return '0 ₫'
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1_000_000_000) {
    const val = abs / 1_000_000_000
    return `${sign}${val.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`
  }
  if (abs >= 1_000_000) {
    const val = abs / 1_000_000
    return `${sign}${val.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`
  }
  return `${sign}${Math.round(abs).toLocaleString('vi-VN')} ₫`
}

export function formatRate(rate: number): string {
  if (!Number.isFinite(rate)) return '0%'
  return `${Number(rate.toFixed(2)).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`
}

export function exportScheduleToCsv(input: LoanInput, result: LoanCalculationResult): string {
  const BOM = '\uFEFF'
  const methodLabel =
    input.method === 'reducing'
      ? input.reducingVariant === 'emi'
        ? 'Dư nợ giảm dần (Trả góp đều EMI)'
        : 'Dư nợ giảm dần (Gốc đều hàng tháng)'
      : 'Dư nợ gốc (Lãi phẳng)'

  const metaLines = [
    `"Phương thức tính lãi","${methodLabel}"`,
    `"Số tiền vay (VND)","${Math.round(input.principal)}"`,
    `"Thời hạn vay (tháng)","${input.termMonths}"`,
    `"Lãi suất cố định (%/năm)","${input.fixedRate}"`,
    `"Lãi suất được ưu đãi (%/năm)","${input.preferentialRate}"`,
    `"Lãi suất mình phải trả (%/năm)","${input.payableRate}"`,
    `"Tổng tiền lãi phải trả (VND)","${Math.round(result.totalInterest)}"`,
    `"Tổng lãi tiết kiệm nhờ ưu đãi (VND)","${Math.round(result.totalInterestSaved)}"`,
    `"Tổng tiền phải trả (VND)","${Math.round(result.totalPayable)}"`,
    '',
  ]

  const headers = [
    'Kỳ',
    'Tháng/Năm',
    'Dư nợ đầu kỳ (VND)',
    'LS cố định (%/năm)',
    'LS được ưu đãi (%/năm)',
    'LS mình phải trả (%/năm)',
    'Tiền gốc (VND)',
    'Tiền lãi phải trả (VND)',
    'Lãi tiết kiệm (VND)',
    'Tổng trả hàng tháng (VND)',
    'Dư nợ cuối kỳ (VND)',
  ]

  const rows = result.schedule.map((row) =>
    [
      row.month,
      row.dateLabel,
      Math.round(row.openingBalance),
      row.fixedRate.toFixed(2),
      row.preferentialRate.toFixed(2),
      row.payableRate.toFixed(2),
      Math.round(row.principalPayment),
      Math.round(row.interestPayment),
      Math.round(row.interestSaved),
      Math.round(row.totalPayment),
      Math.round(row.closingBalance),
    ].join(','),
  )

  return BOM + [...metaLines, headers.join(','), ...rows].join('\n')
}

export function getDefaultStartMonth(): string {
  const now = new Date()
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`
}

export const DEFAULT_LOAN_INPUT: LoanInput = {
  principal: 1_500_000_000,
  termMonths: 120,
  method: 'reducing',
  reducingVariant: 'equal-principal',
  fixedRate: 10.5,
  preferentialRate: 3.0,
  payableRate: 7.5,
  preferentialAllTerm: true,
  preferentialMonths: 24,
  startMonth: getDefaultStartMonth(),
}
