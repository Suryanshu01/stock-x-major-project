import type { FinancialYear } from '@/lib/workspace'

export const CHART_METRICS = [
    { key: 'operatingProfitMargin', label: 'Operating margin', unit: 'percent' },
    { key: 'netProfitMargin', label: 'Net margin', unit: 'percent' },
    { key: 'priceToEarningsRatio', label: 'Price to earnings', unit: 'multiple' },
    { key: 'debtToEquityRatio', label: 'Debt to equity', unit: 'multiple' },
    { key: 'dividendYield', label: 'Dividend yield', unit: 'percent' },
] as const

export function hasNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value)
}

export function formatPercent(value?: number) {
    return hasNumber(value)
        ? new Intl.NumberFormat('en', { style: 'percent', maximumFractionDigits: 1 }).format(value)
        : '—'
}

export function formatMultiple(value?: number) {
    return hasNumber(value) ? `${value.toLocaleString('en', { maximumFractionDigits: 2 })}×` : '—'
}

export function formatAmount(value?: number, currency?: string) {
    if (!hasNumber(value)) return '—'
    return new Intl.NumberFormat('en', {
        notation: 'compact',
        maximumFractionDigits: 1,
        ...(currency && /^[A-Z]{3}$/.test(currency) ? { style: 'currency', currency } : {}),
    }).format(value)
}

export function financialYearLabel(period?: FinancialYear) {
    return period ? `FY ${period.year}` : '—'
}

export function simulateFinancialYear(baseline: FinancialYear, revenueChange: number, marginChange: number) {
    const { revenue, operatingIncome } = baseline
    if (!hasNumber(revenue) || revenue <= 0 || !hasNumber(operatingIncome)) return null

    const baselineMargin = operatingIncome / revenue
    const scenarioRevenue = revenue * (1 + revenueChange / 100)
    const scenarioMargin = baselineMargin + marginChange / 100
    return {
        baselineMargin,
        scenarioRevenue,
        scenarioMargin,
        scenarioIncome: scenarioRevenue * scenarioMargin,
    }
}
