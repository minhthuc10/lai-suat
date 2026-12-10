export type LoanMethod = 'reducing' | 'flat'
export type ReducingVariant = 'equal-principal' | 'emi'
export type DurationMode = 'months' | 'until-date'

export interface AdditionalDisbursement {
  id: string
  /** Nhãn đợt giải ngân (VD: Đợt 2, Đợt 3) */
  label: string
  /** Ngày giải ngân (YYYY-MM-DD) */
  date: string
  /** Số tiền giải ngân thêm (VND) */
  amount: number
}

export interface LoanInput {
  /** Số tiền giải ngân đợt 1 (VND) */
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
  /** Cách tính thời gian ưu đãi: theo số tháng hoặc theo ngày hết hạn */
  preferentialDurationMode: DurationMode
  /** Số tháng được hưởng ưu đãi (khi preferentialAllTerm = false & mode = 'months') */
  preferentialMonths: number
  /** Ngày hết hạn ưu đãi lãi suất (YYYY-MM-DD, khi mode = 'until-date') */
  preferentialEndDate: string
  /** Có chuyển sang lãi suất thả nổi sau thời gian hỗ trợ lãi suất cố định không */
  hasFloatingPhase: boolean
  /** Cách tính thời gian LS cố định: theo số tháng hoặc theo ngày hết hạn */
  fixedDurationMode: DurationMode
  /** Số tháng hỗ trợ lãi suất cố định (khi hasFloatingPhase = true & mode = 'months') */
  fixedSupportMonths: number
  /** Ngày hết hạn lãi suất cố định (YYYY-MM-DD, khi mode = 'until-date') */
  fixedEndDate: string
  /** Lãi suất thả nổi dự kiến sau thời gian cố định (%/năm) */
  floatingRate: number
  /** Ngày giải ngân đợt 1 (YYYY-MM-DD) */
  disbursementDate: string
  /** Ngày thanh toán định kỳ hàng tháng (1..31) */
  monthlyDueDay: number
  /** Nếu ngày giải ngân trước ngày định kỳ trong cùng tháng, có dời kỳ 1 sang tháng sau không */
  shiftFirstPeriodToNextMonth: boolean
  /** Các đợt giải ngân tiếp theo (Đợt 2, Đợt 3...) */
  additionalDisbursements: AdditionalDisbursement[]
}

export interface TrancheInPeriod {
  id: string
  label: string
  dateLabel: string
  amount: number
  interestDays: number
}

export interface TrancheAssignment {
  id: string
  label: string
  dateLabel: string
  amount: number
  periodMonth: number | null
  dueDateLabel: string | null
  interestDays: number
  outOfTerm: boolean
}

export interface PeriodRateSegment {
  days: number
  isFloating: boolean
  isPreferential: boolean
  baseRate: number
  preferentialRate: number
  payableRate: number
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
  /** Tổng số tiền giải ngân thêm trong kỳ này (VND) */
  disbursedInPeriod: number
  /** Danh sách các đợt giải ngân thêm rơi vào kỳ này */
  tranchesInPeriod: TrancheInPeriod[]
  /** Các phân đoạn lãi suất trong kỳ (có > 1 phần tử khi ngày hết hạn rơi vào giữa kỳ) */
  rateSegments: PeriodRateSegment[]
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
  /** Kỳ đang áp dụng (hoặc có phần áp dụng) lãi suất thả nổi */
  isFloating: boolean
  /** Kỳ đầu tiên chuyển từ lãi suất cố định sang thả nổi */
  isFloatingStart: boolean
  /** Kỳ có ngày hết hạn rơi giữa chu kỳ nên lãi suất được tách theo ngày thực tế */
  isSplitRatePeriod: boolean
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

export interface RateStage {
  fromMonth: number
  toMonth: number
  isFloating: boolean
  isPreferential: boolean
  isSplit: boolean
  baseRate: number
  preferentialRate: number
  payableRate: number
}

export interface DateWindowSummary {
  endDateLabel: string
  totalDaysFromDisbursement: number
  lastCoveredPeriod: number
}

export interface LoanCalculationResult {
  schedule: MonthlyScheduleRow[]
  firstPeriod: FirstPeriodInfo
  trancheAssignments: TrancheAssignment[]
  rateStages: RateStage[]
  fixedWindowSummary: DateWindowSummary | null
  preferentialWindowSummary: DateWindowSummary | null
  totalDisbursementCount: number
  additionalDisbursementTotal: number
  maxBalance: number
  effectiveFixedMonths: number
  effectivePreferentialMonths: number
  floatingStartMonth: number | null
  firstFloatingPayment: number | null
  firstFloatingPayableRate: number | null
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

function fromUtcMs(ms: number): CalendarDate {
  const dt = new Date(ms)
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  }
}

function daysBetweenRaw(start: CalendarDate, end: CalendarDate): number {
  return Math.max(0, Math.round((toUtcMs(end) - toUtcMs(start)) / MS_PER_DAY))
}

function daysBetween(start: CalendarDate, end: CalendarDate): number {
  return Math.max(1, daysBetweenRaw(start, end))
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

export function toIsoDate(d: CalendarDate): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
}

export function suggestNextDisbursementDate(baseIso: string, offsetMonths = 3): string {
  const base = parseIsoDate(baseIso)
  const next = addMonthsClamped(base.year, base.month, offsetMonths, base.day)
  return toIsoDate(next)
}

export function addMonthsToIsoDate(baseIso: string, offsetMonths: number): string {
  const base = parseIsoDate(baseIso)
  const next = addMonthsClamped(base.year, base.month, offsetMonths, base.day)
  return toIsoDate(next)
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
  const initialPrincipal = Math.max(0, Number.isFinite(input.principal) ? input.principal : 0)
  const termMonths = Math.max(1, Math.min(600, Math.round(Number.isFinite(input.termMonths) ? input.termMonths : 12)))
  const fixedRate = Math.max(0, Number.isFinite(input.fixedRate) ? input.fixedRate : 0)
  const payableRate = Math.max(0, Number.isFinite(input.payableRate) ? input.payableRate : 0)
  const preferentialRate = Math.max(0, Number.isFinite(input.preferentialRate) ? input.preferentialRate : 0)

  const hasFloatingPhase = Boolean(input.hasFloatingPhase)
  const floatingRate = Math.max(0, Number.isFinite(input.floatingRate) ? input.floatingRate : fixedRate)
  const fixedDurationMode: DurationMode = input.fixedDurationMode === 'until-date' ? 'until-date' : 'months'
  const preferentialDurationMode: DurationMode =
    input.preferentialDurationMode === 'until-date' ? 'until-date' : 'months'

  const disbursement = parseIsoDate(input.disbursementDate)
  const disbursementMs = toUtcMs(disbursement)
  const safeDueDay = Math.max(1, Math.min(31, Math.round(Number.isFinite(input.monthlyDueDay) ? input.monthlyDueDay : 25)))
  const { firstDue, canShiftToNextMonth, isShifted } = resolveFirstDueDate(
    disbursement,
    safeDueDay,
    Boolean(input.shiftFirstPeriodToNextMonth),
  )

  const fixedMonthsLimit = hasFloatingPhase
    ? Math.max(1, Math.min(termMonths, Math.round(Number.isFinite(input.fixedSupportMonths) ? input.fixedSupportMonths : 24)))
    : termMonths
  const promoMonthsLimit = input.preferentialAllTerm
    ? termMonths
    : Math.max(0, Math.min(termMonths, Math.round(Number.isFinite(input.preferentialMonths) ? input.preferentialMonths : 24)))

  const fixedEndDateObj = parseIsoDate(
    input.fixedEndDate || addMonthsToIsoDate(input.disbursementDate, fixedMonthsLimit),
  )
  const fixedEndMs = toUtcMs(fixedEndDateObj)

  const prefEndDateObj = parseIsoDate(
    input.preferentialEndDate || addMonthsToIsoDate(input.disbursementDate, promoMonthsLimit),
  )
  const prefEndMs = toUtcMs(prefEndDateObj)

  // Pre-compute due dates for all periods
  const periodDueDates: CalendarDate[] = []
  for (let m = 1; m <= termMonths; m++) {
    periodDueDates.push(
      m === 1 ? firstDue : addMonthsClamped(firstDue.year, firstDue.month, m - 1, safeDueDay),
    )
  }

  // Assign each additional disbursement to its exact period (prevDate, dueDate]
  const rawTranches = Array.isArray(input.additionalDisbursements) ? input.additionalDisbursements : []
  const tranchesByPeriod = new Map<number, { tranche: TrancheInPeriod; startMs: number }[]>()
  const trancheAssignments: TrancheAssignment[] = []
  let additionalDisbursementTotal = 0

  for (let idx = 0; idx < rawTranches.length; idx++) {
    const raw = rawTranches[idx]
    const amount = Math.max(0, Number.isFinite(raw.amount) ? raw.amount : 0)
    const parsedDate = parseIsoDate(raw.date)
    const dateMs = toUtcMs(parsedDate)
    const label = (raw.label || `Đợt ${idx + 2}`).trim()

    let assignedPeriod: number | null = null
    let assignedDue: CalendarDate | null = null
    let interestDays = 0
    let effectiveStartMs = dateMs

    for (let m = 1; m <= termMonths; m++) {
      const due = periodDueDates[m - 1]
      const dueMs = toUtcMs(due)
      const prev = m === 1 ? disbursement : periodDueDates[m - 2]
      const prevMs = toUtcMs(prev)

      if (m === 1 ? dateMs <= dueMs : dateMs > prevMs && dateMs <= dueMs) {
        assignedPeriod = m
        assignedDue = due
        const effectiveStart = m === 1 && dateMs < prevMs ? prev : parsedDate
        effectiveStartMs = toUtcMs(effectiveStart)
        interestDays = daysBetweenRaw(effectiveStart, due)
        break
      }
    }

    if (assignedPeriod !== null && assignedDue !== null) {
      if (amount > 0) {
        additionalDisbursementTotal += amount
        const list = tranchesByPeriod.get(assignedPeriod) ?? []
        list.push({
          tranche: {
            id: raw.id,
            label,
            dateLabel: formatCalendarDate(parsedDate),
            amount,
            interestDays,
          },
          startMs: effectiveStartMs,
        })
        tranchesByPeriod.set(assignedPeriod, list)
      }
      trancheAssignments.push({
        id: raw.id,
        label,
        dateLabel: formatCalendarDate(parsedDate),
        amount,
        periodMonth: assignedPeriod,
        dueDateLabel: formatCalendarDate(assignedDue),
        interestDays,
        outOfTerm: false,
      })
    } else {
      trancheAssignments.push({
        id: raw.id,
        label,
        dateLabel: formatCalendarDate(parsedDate),
        amount,
        periodMonth: null,
        dueDateLabel: null,
        interestDays: 0,
        outOfTerm: true,
      })
    }
  }

  const schedule: MonthlyScheduleRow[] = []
  let balance = initialPrincipal
  let cumulativeDisbursedPrincipal = initialPrincipal
  let cumulativePrincipal = 0
  let cumulativeInterest = 0
  let totalFixedInterest = 0
  let maxBalance = initialPrincipal

  let currentEmi = 0
  let lastEmiRate = -1
  let prevDate: CalendarDate = disbursement
  let seenFloating = false
  let lastFixedCoveredPeriod = 0
  let lastPromoCoveredPeriod = 0

  for (let m = 1; m <= termMonths; m++) {
    const dueDate = periodDueDates[m - 1]
    const prevMs = toUtcMs(prevDate)
    const dueMs = toUtcMs(dueDate)
    const daysInPeriod = daysBetween(prevDate, dueDate)
    const isProratedFirstPeriod = m === 1
    const periodTrancheEntries = tranchesByPeriod.get(m) ?? []
    const tranchesInPeriod = periodTrancheEntries.map((e) => e.tranche)
    const disbursedInPeriod = tranchesInPeriod.reduce((sum, t) => sum + t.amount, 0)

    // Collect mid-period split dates if date-based expiration falls strictly inside (prevDate, dueDate)
    const boundaries: number[] = [prevMs, dueMs]
    if (hasFloatingPhase && fixedDurationMode === 'until-date' && fixedEndMs > prevMs && fixedEndMs < dueMs) {
      boundaries.push(fixedEndMs)
    }
    if (!input.preferentialAllTerm && preferentialDurationMode === 'until-date' && prefEndMs > prevMs && prefEndMs < dueMs) {
      boundaries.push(prefEndMs)
    }
    const sortedBounds = Array.from(new Set(boundaries)).sort((a, b) => a - b)

    const rateSegments: PeriodRateSegment[] = []
    let existingInterestPayable = 0
    let existingInterestBaseLine = 0
    let addedInterestPayable = 0
    let addedInterestBaseLine = 0

    const openingBalance = balance
    const existingInterestBase =
      input.method === 'reducing' ? openingBalance : cumulativeDisbursedPrincipal

    for (let s = 0; s < sortedBounds.length - 1; s++) {
      const segStartMs = sortedBounds[s]
      const segEndMs = sortedBounds[s + 1]
      const segDays = Math.max(1, Math.round((segEndMs - segStartMs) / MS_PER_DAY))

      const segIsFloating = hasFloatingPhase
        ? fixedDurationMode === 'until-date'
          ? segStartMs >= fixedEndMs
          : m > fixedMonthsLimit
        : false

      const segInPromo = input.preferentialAllTerm
        ? true
        : preferentialDurationMode === 'until-date'
          ? segStartMs < prefEndMs
          : m <= promoMonthsLimit

      const segBaseRate = segIsFloating ? floatingRate : fixedRate
      const segPreferentialRate = segInPromo ? preferentialRate : 0
      const segPayableRate = !segInPromo
        ? segBaseRate
        : segIsFloating
          ? Math.max(0, Math.round((floatingRate - preferentialRate) * 100) / 100)
          : payableRate
      const segIsPreferential = segInPromo && (segPreferentialRate > 0 || segPayableRate !== segBaseRate)

      rateSegments.push({
        days: segDays,
        isFloating: segIsFloating,
        isPreferential: segIsPreferential,
        baseRate: segBaseRate,
        preferentialRate: segPreferentialRate,
        payableRate: segPayableRate,
      })

      if (isProratedFirstPeriod) {
        existingInterestPayable += existingInterestBase * (segPayableRate / 100) * (segDays / 365)
        existingInterestBaseLine += existingInterestBase * (segBaseRate / 100) * (segDays / 365)
      } else {
        const weight = segDays / daysInPeriod
        existingInterestPayable += existingInterestBase * (segPayableRate / 100 / 12) * weight
        existingInterestBaseLine += existingInterestBase * (segBaseRate / 100 / 12) * weight
      }

      // Day-weighted interest for any new tranches overlapping this sub-segment
      for (const entry of periodTrancheEntries) {
        const overlapStart = Math.max(entry.startMs, segStartMs)
        const overlapEnd = segEndMs
        if (overlapEnd > overlapStart && entry.tranche.amount > 0) {
          const overlapDays = Math.round((overlapEnd - overlapStart) / MS_PER_DAY)
          if (overlapDays > 0) {
            addedInterestPayable += entry.tranche.amount * (segPayableRate / 100) * (overlapDays / 365)
            addedInterestBaseLine += entry.tranche.amount * (segBaseRate / 100) * (overlapDays / 365)
          }
        }
      }
    }

    // Effective day-weighted rates for display in table/chart
    const totalSegDays = Math.max(1, rateSegments.reduce((sum, seg) => sum + seg.days, 0))
    const rowBaseRate =
      Math.round(
        (rateSegments.reduce((sum, seg) => sum + seg.baseRate * seg.days, 0) / totalSegDays) * 100,
      ) / 100
    const rowPreferentialRate =
      Math.round(
        (rateSegments.reduce((sum, seg) => sum + seg.preferentialRate * seg.days, 0) / totalSegDays) * 100,
      ) / 100
    const rowPayableRate =
      Math.round(
        (rateSegments.reduce((sum, seg) => sum + seg.payableRate * seg.days, 0) / totalSegDays) * 100,
      ) / 100

    const isSplitRatePeriod = rateSegments.length > 1
    const hasAnyFloating = rateSegments.some((seg) => seg.isFloating)
    const hasAnyFixed = rateSegments.some((seg) => !seg.isFloating)
    const hasAnyPreferential = rateSegments.some((seg) => seg.isPreferential)

    if (hasAnyFixed) lastFixedCoveredPeriod = m
    if (hasAnyPreferential) lastPromoCoveredPeriod = m

    const isFloating = hasAnyFloating
    const isFloatingStart = hasAnyFloating && !seenFloating
    if (hasAnyFloating) seenFloating = true

    const interestPayment = existingInterestPayable + addedInterestPayable
    const fixedInterestBaseline = existingInterestBaseLine + addedInterestBaseLine
    const interestSaved = Math.max(0, fixedInterestBaseline - interestPayment)

    const balanceWithAdditions = openingBalance + disbursedInPeriod
    maxBalance = Math.max(maxBalance, balanceWithAdditions)

    const remainingMonths = termMonths - m + 1
    const monthlyPayableRate = rowPayableRate / 100 / 12
    let principalPayment: number
    if (m === termMonths) {
      principalPayment = balanceWithAdditions
    } else if (input.method === 'reducing' && input.reducingVariant === 'emi') {
      if (m === 1 || disbursedInPeriod > 0 || isSplitRatePeriod) {
        const standardPmt = calculatePmt(balanceWithAdditions, monthlyPayableRate, remainingMonths)
        const standardFullMonthInterest = balanceWithAdditions * monthlyPayableRate
        principalPayment = Math.min(balanceWithAdditions, Math.max(0, standardPmt - standardFullMonthInterest))
        lastEmiRate = -1
      } else {
        if (Math.abs(rowPayableRate - lastEmiRate) > 0.0001) {
          currentEmi = calculatePmt(balanceWithAdditions, monthlyPayableRate, remainingMonths)
          lastEmiRate = rowPayableRate
        }
        principalPayment = Math.min(balanceWithAdditions, Math.max(0, currentEmi - interestPayment))
      }
    } else {
      principalPayment = balanceWithAdditions / remainingMonths
    }

    const totalPayment = principalPayment + interestPayment
    const closingBalance = Math.max(0, balanceWithAdditions - principalPayment)

    balance = closingBalance
    cumulativeDisbursedPrincipal += disbursedInPeriod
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
      disbursedInPeriod,
      tranchesInPeriod,
      rateSegments,
      openingBalance,
      fixedRate: rowBaseRate,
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
      isPreferential: hasAnyPreferential,
      isFloating,
      isFloatingStart,
      isSplitRatePeriod,
    })

    prevDate = dueDate
  }

  // Group consecutive periods with identical rate phase & rates into clean RateStages
  const rateStages: RateStage[] = []
  for (const row of schedule) {
    const prev = rateStages[rateStages.length - 1]
    if (
      prev &&
      !prev.isSplit &&
      !row.isSplitRatePeriod &&
      prev.isFloating === row.isFloating &&
      prev.isPreferential === row.isPreferential &&
      Math.abs(prev.baseRate - row.fixedRate) < 0.001 &&
      Math.abs(prev.payableRate - row.payableRate) < 0.001
    ) {
      prev.toMonth = row.month
    } else {
      rateStages.push({
        fromMonth: row.month,
        toMonth: row.month,
        isFloating: row.isFloating,
        isPreferential: row.isPreferential,
        isSplit: row.isSplitRatePeriod,
        baseRate: row.fixedRate,
        preferentialRate: row.preferentialRate,
        payableRate: row.payableRate,
      })
    }
  }

  const fixedWindowSummary: DateWindowSummary | null =
    hasFloatingPhase && fixedDurationMode === 'until-date'
      ? {
          endDateLabel: formatCalendarDate(fixedEndDateObj),
          totalDaysFromDisbursement: Math.max(0, Math.round((fixedEndMs - disbursementMs) / MS_PER_DAY)),
          lastCoveredPeriod: lastFixedCoveredPeriod,
        }
      : null

  const preferentialWindowSummary: DateWindowSummary | null =
    !input.preferentialAllTerm && preferentialDurationMode === 'until-date'
      ? {
          endDateLabel: formatCalendarDate(prefEndDateObj),
          totalDaysFromDisbursement: Math.max(0, Math.round((prefEndMs - disbursementMs) / MS_PER_DAY)),
          lastCoveredPeriod: lastPromoCoveredPeriod,
        }
      : null

  const effectiveFixedMonths =
    hasFloatingPhase && fixedDurationMode === 'until-date' ? lastFixedCoveredPeriod : fixedMonthsLimit
  const effectivePreferentialMonths =
    !input.preferentialAllTerm && preferentialDurationMode === 'until-date'
      ? lastPromoCoveredPeriod
      : promoMonthsLimit

  const totalPrincipal = initialPrincipal + additionalDisbursementTotal
  const totalInterest = cumulativeInterest
  const totalPayable = totalPrincipal + totalInterest
  const totalInterestSaved = Math.max(0, totalFixedInterest - totalInterest)
  const activeAdditionalCount = trancheAssignments.filter((t) => !t.outOfTerm && t.amount > 0).length
  const floatingRow = schedule.find((r) => r.isFloatingStart) ?? null

  const payments = schedule.map((r) => r.totalPayment)
  const firstRow = schedule[0]
  const firstMonthPayment = payments[0] ?? 0
  const secondMonthPayment = payments[1] ?? firstMonthPayment
  const lastMonthPayment = payments[payments.length - 1] ?? 0
  const maxMonthlyPayment = payments.length > 0 ? Math.max(...payments) : 0
  const minMonthlyPayment = payments.length > 0 ? Math.min(...payments) : 0
  const averageMonthlyPayment = payments.length > 0 ? totalPayable / termMonths : 0
  const effectiveAnnualRate =
    totalPrincipal > 0 && termMonths > 0 ? (totalInterest / totalPrincipal / (termMonths / 12)) * 100 : 0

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
    trancheAssignments,
    rateStages,
    fixedWindowSummary,
    preferentialWindowSummary,
    totalDisbursementCount: 1 + activeAdditionalCount,
    additionalDisbursementTotal,
    maxBalance,
    effectiveFixedMonths,
    effectivePreferentialMonths,
    floatingStartMonth: floatingRow ? floatingRow.month : null,
    firstFloatingPayment: floatingRow ? floatingRow.totalPayment : null,
    firstFloatingPayableRate: floatingRow ? floatingRow.payableRate : null,
    firstMonthPayment,
    secondMonthPayment,
    lastMonthPayment,
    maxMonthlyPayment,
    minMonthlyPayment,
    averageMonthlyPayment,
    totalPrincipal,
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

  const trancheMetaLines = result.trancheAssignments.map(
    (t) =>
      `"${t.label}","${t.dateLabel} · ${Math.round(t.amount)} VND (${
        t.outOfTerm ? 'Ngoài kỳ hạn vay' : `Kỳ ${t.periodMonth} · ${t.interestDays} ngày lãi`
      })"`,
  )

  const floatingMetaLines = input.hasFloatingPhase
    ? [
        input.fixedDurationMode === 'until-date' && result.fixedWindowSummary
          ? `"Thời gian lãi suất cố định","Đến ngày ${result.fixedWindowSummary.endDateLabel} (${result.fixedWindowSummary.totalDaysFromDisbursement} ngày)"`
          : `"Thời gian lãi suất cố định","${result.effectiveFixedMonths} tháng"`,
        `"Lãi suất thả nổi sau đó (%/năm)","${input.floatingRate}"`,
      ]
    : [`"Chế độ lãi suất cố định","Cố định toàn kỳ"`]

  const promoMetaLine = input.preferentialAllTerm
    ? `"Thời gian ưu đãi lãi suất","Toàn kỳ (${input.termMonths} tháng)"`
    : input.preferentialDurationMode === 'until-date' && result.preferentialWindowSummary
      ? `"Thời gian ưu đãi lãi suất","Đến ngày ${result.preferentialWindowSummary.endDateLabel} (${result.preferentialWindowSummary.totalDaysFromDisbursement} ngày)"`
      : `"Thời gian ưu đãi lãi suất","${result.effectivePreferentialMonths} tháng"`

  const metaLines = [
    `"Phương thức tính lãi","${methodLabel}"`,
    `"Đợt 1 (Ngày giải ngân)","${result.firstPeriod.disbursementDateLabel} · ${Math.round(input.principal)} VND"`,
    ...trancheMetaLines,
    `"Tổng số tiền giải ngân (${result.totalDisbursementCount} đợt)","${Math.round(result.totalPrincipal)}"`,
    `"Ngày thanh toán định kỳ hàng tháng","Ngày ${input.monthlyDueDay}"`,
    `"Kỳ 1 đến hạn","${result.firstPeriod.dueDateLabel} (${result.firstPeriod.days} ngày)"`,
    `"Thời hạn vay (tháng)","${input.termMonths}"`,
    `"Lãi suất cố định (%/năm)","${input.fixedRate}"`,
    `"Lãi suất được ưu đãi (%/năm)","${input.preferentialRate}"`,
    `"Lãi suất mình phải trả giai đoạn đầu (%/năm)","${input.payableRate}"`,
    ...floatingMetaLines,
    promoMetaLine,
    `"Tổng tiền lãi phải trả (VND)","${Math.round(result.totalInterest)}"`,
    `"Tổng lãi tiết kiệm nhờ ưu đãi (VND)","${Math.round(result.totalInterestSaved)}"`,
    `"Tổng tiền phải trả (VND)","${Math.round(result.totalPayable)}"`,
    '',
  ]

  const headers = [
    'Kỳ',
    'Ngày thanh toán',
    'Số ngày',
    'Giai đoạn lãi suất',
    'Dư nợ đầu kỳ (VND)',
    'Giải ngân thêm (VND)',
    'LS cố định / thả nổi (%/năm)',
    'LS được ưu đãi (%/năm)',
    'LS mình phải trả (%/năm)',
    'Tiền gốc (VND)',
    'Tiền lãi phải trả (VND)',
    'Lãi tiết kiệm (VND)',
    'Tổng trả trong kỳ (VND)',
    'Dư nợ cuối kỳ (VND)',
  ]

  const rows = result.schedule.map((row) => {
    const stageLabel = row.isSplitRatePeriod
      ? `Chuyển tiếp (${row.rateSegments.map((s) => `${s.days}d:${s.payableRate}%`).join(' + ')})`
      : `${row.isFloating ? 'Thả nổi' : 'Cố định'}${row.isPreferential ? ' · Ưu đãi' : ''}`
    return [
      row.month,
      row.dueDateLabel,
      row.daysInPeriod,
      stageLabel,
      Math.round(row.openingBalance),
      Math.round(row.disbursedInPeriod),
      row.fixedRate.toFixed(2),
      row.preferentialRate.toFixed(2),
      row.payableRate.toFixed(2),
      Math.round(row.principalPayment),
      Math.round(row.interestPayment),
      Math.round(row.interestSaved),
      Math.round(row.totalPayment),
      Math.round(row.closingBalance),
    ].join(',')
  })

  return BOM + [...metaLines, headers.join(','), ...rows].join('\n')
}

export function getDefaultDisbursementDate(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

const DEFAULT_DISBURSEMENT = getDefaultDisbursementDate()

export const DEFAULT_LOAN_INPUT: LoanInput = {
  principal: 1_500_000_000,
  termMonths: 120,
  method: 'reducing',
  reducingVariant: 'equal-principal',
  fixedRate: 10.5,
  preferentialRate: 3.0,
  payableRate: 7.5,
  preferentialAllTerm: true,
  preferentialDurationMode: 'months',
  preferentialMonths: 24,
  preferentialEndDate: addMonthsToIsoDate(DEFAULT_DISBURSEMENT, 24),
  hasFloatingPhase: false,
  fixedDurationMode: 'months',
  fixedSupportMonths: 24,
  fixedEndDate: addMonthsToIsoDate(DEFAULT_DISBURSEMENT, 24),
  floatingRate: 12.5,
  disbursementDate: DEFAULT_DISBURSEMENT,
  monthlyDueDay: 25,
  shiftFirstPeriodToNextMonth: false,
  additionalDisbursements: [],
}

export { fromUtcMs }
