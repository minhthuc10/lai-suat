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
  /** Ngày giải ngân đợt 1 (YYYY-MM-DD) */
  disbursementDate: string
  /** Ngày thanh toán định kỳ hàng tháng (1..31) */
  monthlyDueDay: number
  /** Nếu ngày giải ngân trước ngày định kỳ trong cùng tháng, có dời kỳ 1 sang tháng sau không */
  shiftFirstPeriodToNextMonth: boolean
}

export interface MonthlyScheduleRow {
  month: number
  /** Ngày bắt đầu tính lãi của kỳ (dd/MM/yyyy) */
  periodStartLabel: string
  /** Ngày đến hạn thanh toán (dd/MM/yyyy) */
  dueDateLabel: string
  /** Nhãn tháng/năm ngắn (T12/2026) */
  dateLabel: string
  /** Số ngày thực tế trong kỳ */
  daysInPeriod: number
  /** Kỳ đầu tính lãi theo số ngày thực tế / 365 */
  isProratedFirstPeriod: boolean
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

export interface FirstPeriodInfo {
  disbursementDateLabel: string
  dueDateLabel: string
  days: number
  /** True when disbursement day < monthly due day in the same month (so user may optionally shift to next month) */
  canShiftToNextMonth: boolean
  isShiftedToNextMonth: boolean
  interestPayment: number
  principalPayment: number
  totalPayment: number
}

export interface LoanCalculationResult {
  schedule: MonthlyScheduleRow[]
  firstPeriod: FirstPeriodInfo
  firstMonthPayment: number
  secondMonthPayment: number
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

interface CalendarDate {
  year: number
  month: number // 1..12
  day: number // 1..31
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function clampDate(year: number, month: number, desiredDay: number): CalendarDate {
  const maxDay = daysInMonth(year, month)
  return {
    year,
    month,
    day: Math.max(1, Math.min(maxDay, Math.round(desiredDay))),
  }
}

function addMonthsClamped(year: number, month: number, offsetMonths: number, desiredDay: number): CalendarDate {
  const zeroBased = year * 12 + (month - 1) + offsetMonths
  const targetYear = Math.floor(zeroBased / 12)
  const targetMonth = (zeroBased % 12) + 1
  return clampDate(targetYear, targetMonth, desiredDay)
}

function toUtcMs(d: CalendarDate): number {
  return Date.UTC(d.year, d.month - 1, d.day)
}

function daysBetween(start: CalendarDate, end: CalendarDate): number {
  return Math.max(1, Math.round((toUtcMs(end) - toUtcMs(start)) / MS_PER_DAY))
}

function parseIsoDate(iso: string): CalendarDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso ?? '').trim())
  if (match) {
    const year = Math.max(1970, Math.min(2100, Number(match[1])))
    const month = Math.max(1, Math.min(12, Number(match[2])))
    const day = Math.max(1, Math.min(daysInMonth(year, month), Number(match[3])))
    return { year, month, day }
  }
  const now = new Date()
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  }
}

export function formatCalendarDate(d: CalendarDate): string {
  return `${String(d.day).padStart(2, '0')}/${String(d.month).padStart(2, '0')}/${d.year}`
}

function formatMonthShort(d: CalendarDate): string {
  return `T${String(d.month).padStart(2, '0')}/${d.year}`
}

function resolveFirstDueDate(
  disbursement: CalendarDate,
  monthlyDueDay: number,
  shiftFirstPeriodToNextMonth: boolean,
): { firstDue: CalendarDate; canShiftToNextMonth: boolean; isShifted: boolean } {
  const safeDueDay = Math.max(1, Math.min(31, Math.round(Number.isFinite(monthlyDueDay) ? monthlyDueDay : 25)))
  const sameMonthDue = clampDate(disbursement.year, disbursement.month, safeDueDay)
  const canShiftToNextMonth = toUtcMs(sameMonthDue) > toUtcMs(disbursement)

  if (canShiftToNextMonth && !shiftFirstPeriodToNextMonth) {
    return {
      firstDue: sameMonthDue,
      canShiftToNextMonth: true,
      isShifted: false,
    }
  }

  return {
    firstDue: addMonthsClamped(disbursement.year, disbursement.month, 1, safeDueDay),
    canShiftToNextMonth,
    isShifted: canShiftToNextMonth && shiftFirstPeriodToNextMonth,
  }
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

  const disbursement = parseIsoDate(input.disbursementDate)
  const safeDueDay = Math.max(1, Math.min(31, Math.round(Number.isFinite(input.monthlyDueDay) ? input.monthlyDueDay : 25)))
  const { firstDue, canShiftToNextMonth, isShifted } = resolveFirstDueDate(
    disbursement,
    safeDueDay,
    Boolean(input.shiftFirstPeriodToNextMonth),
  )

  const schedule: MonthlyScheduleRow[] = []
  let balance = principal
  let cumulativePrincipal = 0
  let cumulativeInterest = 0
  let totalFixedInterest = 0

  let currentEmi = 0
  let lastEmiRate = -1
  let prevDate: CalendarDate = disbursement

  for (let m = 1; m <= termMonths; m++) {
    const dueDate =
      m === 1 ? firstDue : addMonthsClamped(firstDue.year, firstDue.month, m - 1, safeDueDay)
    const daysInPeriod = daysBetween(prevDate, dueDate)
    const isProratedFirstPeriod = m === 1

    const isPreferential = m <= activePreferentialMonths && (preferentialRate > 0 || payableRate !== fixedRate)
    const rowFixedRate = fixedRate
    const rowPayableRate = m <= activePreferentialMonths ? payableRate : fixedRate
    const rowPreferentialRate = m <= activePreferentialMonths ? preferentialRate : 0

    const monthlyPayableRate = rowPayableRate / 100 / 12
    const monthlyFixedRate = rowFixedRate / 100 / 12

    const openingBalance = balance
    const interestBase = input.method === 'reducing' ? openingBalance : principal

    // Kỳ 1 tính lãi theo số ngày thực tế từ ngày giải ngân đợt 1 đến ngày thanh toán định kỳ (chuẩn /365 ngày)
    const interestPayment = isProratedFirstPeriod
      ? interestBase * (rowPayableRate / 100) * (daysInPeriod / 365)
      : interestBase * monthlyPayableRate
    const fixedInterestBaseline = isProratedFirstPeriod
      ? interestBase * (rowFixedRate / 100) * (daysInPeriod / 365)
      : interestBase * monthlyFixedRate
    const interestSaved = Math.max(0, fixedInterestBaseline - interestPayment)

    let principalPayment: number
    if (m === termMonths) {
      principalPayment = openingBalance
    } else if (input.method === 'reducing' && input.reducingVariant === 'emi') {
      const remainingMonths = termMonths - m + 1
      if (m === 1) {
        const standardFirstPmt = calculatePmt(openingBalance, monthlyPayableRate, remainingMonths)
        const standardFirstInterest = openingBalance * monthlyPayableRate
        principalPayment = Math.min(openingBalance, Math.max(0, standardFirstPmt - standardFirstInterest))
        lastEmiRate = -1 // Recalculate constant EMI cleanly for periods 2..N
      } else {
        if (rowPayableRate !== lastEmiRate || m === 2) {
          currentEmi = calculatePmt(openingBalance, monthlyPayableRate, remainingMonths)
          lastEmiRate = rowPayableRate
        }
        principalPayment = Math.min(openingBalance, Math.max(0, currentEmi - interestPayment))
      }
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
      periodStartLabel: formatCalendarDate(prevDate),
      dueDateLabel: formatCalendarDate(dueDate),
      dateLabel: formatMonthShort(dueDate),
      daysInPeriod,
      isProratedFirstPeriod,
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

    prevDate = dueDate
  }

  const totalInterest = cumulativeInterest
  const totalPayable = principal + totalInterest
  const totalInterestSaved = Math.max(0, totalFixedInterest - totalInterest)

  const payments = schedule.map((r) => r.totalPayment)
  const firstRow = schedule[0]
  const firstMonthPayment = payments[0] ?? 0
  const secondMonthPayment = payments[1] ?? firstMonthPayment
  const lastMonthPayment = payments[payments.length - 1] ?? 0
  const maxMonthlyPayment = payments.length > 0 ? Math.max(...payments) : 0
  const minMonthlyPayment = payments.length > 0 ? Math.min(...payments) : 0
  const averageMonthlyPayment = payments.length > 0 ? totalPayable / termMonths : 0
  const effectiveAnnualRate =
    principal > 0 && termMonths > 0 ? (totalInterest / principal / (termMonths / 12)) * 100 : 0

  return {
    schedule,
    firstPeriod: {
      disbursementDateLabel: formatCalendarDate(disbursement),
      dueDateLabel: firstRow ? firstRow.dueDateLabel : formatCalendarDate(firstDue),
      days: firstRow ? firstRow.daysInPeriod : daysBetween(disbursement, firstDue),
      canShiftToNextMonth,
      isShiftedToNextMonth: isShifted,
      interestPayment: firstRow ? firstRow.interestPayment : 0,
      principalPayment: firstRow ? firstRow.principalPayment : 0,
      totalPayment: firstRow ? firstRow.totalPayment : 0,
    },
    firstMonthPayment,
    secondMonthPayment,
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
    `"Ngày giải ngân đợt 1","${result.firstPeriod.disbursementDateLabel}"`,
    `"Ngày thanh toán định kỳ hàng tháng","Ngày ${input.monthlyDueDay}"`,
    `"Kỳ 1 đến hạn","${result.firstPeriod.dueDateLabel} (${result.firstPeriod.days} ngày)"`,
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
    'Ngày thanh toán',
    'Số ngày',
    'Dư nợ đầu kỳ (VND)',
    'LS cố định (%/năm)',
    'LS được ưu đãi (%/năm)',
    'LS mình phải trả (%/năm)',
    'Tiền gốc (VND)',
    'Tiền lãi phải trả (VND)',
    'Lãi tiết kiệm (VND)',
    'Tổng trả trong kỳ (VND)',
    'Dư nợ cuối kỳ (VND)',
  ]

  const rows = result.schedule.map((row) =>
    [
      row.month,
      row.dueDateLabel,
      row.daysInPeriod,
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

export function getDefaultDisbursementDate(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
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
  disbursementDate: getDefaultDisbursementDate(),
  monthlyDueDay: 25,
  shiftFirstPeriodToNextMonth: false,
}
