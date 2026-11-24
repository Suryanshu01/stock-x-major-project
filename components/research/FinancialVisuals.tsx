'use client'

import { useState } from 'react'
import { BarChart3, SlidersHorizontal } from 'lucide-react'
import {
    CHART_METRICS, financialYearLabel, formatAmount, formatMultiple, formatPercent, hasNumber, simulateFinancialYear,
} from '@/lib/financial-metrics'
import type { FinancialYear } from '@/lib/workspace'

type ChartMetric = (typeof CHART_METRICS)[number]['key']

function AnnualChart({ history }: { history: FinancialYear[] }) {
    const [metric, setMetric] = useState<ChartMetric>('operatingProfitMargin')
    const selected = CHART_METRICS.find((option) => option.key === metric) ?? CHART_METRICS[0]
    const points = history
        .map((period) => ({ period, value: period[metric] }))
        .filter((point): point is { period: FinancialYear; value: number } => hasNumber(point.value))
        .reverse()
    const values = points.map((point) => point.value)
    const min = Math.min(0, ...values)
    const max = Math.max(0, ...values)
    const range = max - min || 1
    const zero = -min / range * 100
    const format = selected.unit === 'percent' ? formatPercent : formatMultiple

    return (
        <section className="stock-panel p-4 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <BarChart3 size={20} className="shrink-0 text-stock-green" aria-hidden="true" />
                        <h2 className="text-xl font-bold tracking-tight">Annual financial charts</h2>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">Fiscal-year ratios from Financial Modeling Prep</p>
                </div>
                <label className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stock-muted">
                    Chart metric
                    <select value={metric} onChange={(event) => setMetric(event.target.value as ChartMetric)}
                        className="rounded-lg border border-stock-line bg-stock-canvas px-3 py-2 text-sm text-stock-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-stock-green">
                        {CHART_METRICS.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
                    </select>
                </label>
            </div>

            {points.length ? (
                <figure aria-label={selected.label + ' by fiscal year'} className="rounded-xl bg-stock-canvas px-2 pb-4 pt-5 sm:px-5 sm:pt-6">
                    <div className="relative">
                        <div className="stock-chart-grid absolute inset-x-0 top-0 h-36 border-t border-stock-line sm:h-52" aria-hidden="true">
                            <div className="absolute inset-x-0 border-t border-stock-green/35" style={{ bottom: `${zero}%` }} />
                        </div>
                        <ol className="relative grid gap-1 sm:gap-4" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
                            {points.map(({ period, value }) => {
                                const end = (value - min) / range * 100
                                return (
                                    <li key={period.year} className="min-w-0 text-center">
                                        <div className="relative mx-auto h-36 w-3/5 max-w-[5.75rem] sm:h-52" aria-hidden="true">
                                            <div className={`absolute inset-x-0 rounded-md ${value < 0 ? 'bg-rose-600' : 'bg-stock-green'}`}
                                                style={{ bottom: `${Math.min(zero, end)}%`, height: `${Math.abs(end - zero)}%` }} />
                                        </div>
                                        <div className="pt-2.5 text-[11px] font-medium text-stock-muted sm:text-xs">{financialYearLabel(period)}</div>
                                        <div className="mt-0.5 break-words text-xs font-bold tabular-nums tracking-tight text-stock-ink sm:text-sm">{format(value)}</div>
                                    </li>
                                )
                            })}
                        </ol>
                    </div>
                </figure>
            ) : (
                <p className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-600">
                    Annual values for this metric are unavailable for this ticker.
                </p>
            )}
        </section>
    )
}

const SCENARIOS = [
    { label: 'Stress', revenue: -10, margin: -3 },
    { label: 'Reported base', revenue: 0, margin: 0 },
    { label: 'Upside', revenue: 10, margin: 2 },
]

function WhatIfSimulator({ baseline }: { baseline?: FinancialYear }) {
    const [revenueChange, setRevenueChange] = useState(0)
    const [marginChange, setMarginChange] = useState(0)
    const outcome = baseline && simulateFinancialYear(baseline, revenueChange, marginChange)
    const rows = outcome && [
        { label: 'Revenue', actual: formatAmount(baseline?.revenue, baseline?.currency), scenario: formatAmount(outcome.scenarioRevenue, baseline?.currency) },
        { label: 'Operating margin', actual: formatPercent(outcome.baselineMargin), scenario: formatPercent(outcome.scenarioMargin) },
        { label: 'Operating income', actual: formatAmount(baseline?.operatingIncome, baseline?.currency), scenario: formatAmount(outcome.scenarioIncome, baseline?.currency) },
    ]

    return (
        <section className="stock-panel p-4 sm:p-7">
            <div className="flex items-center gap-2">
                <SlidersHorizontal size={19} className="text-stock-green" aria-hidden="true" />
                <h2 className="text-xl font-bold tracking-tight">What-if simulator</h2>
            </div>
            {rows ? (
                <>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                        Test assumptions against the {financialYearLabel(baseline)} operating results{baseline?.currency ? ` in ${baseline.currency}` : ''}.
                    </p>
                    <div className="my-4 flex flex-wrap gap-2">
                        {SCENARIOS.map(({ label, revenue, margin }) => {
                            const active = revenueChange === revenue && marginChange === margin
                            return (
                                <button key={label} type="button" aria-pressed={active}
                                    onClick={() => {
                                        setRevenueChange(revenue)
                                        setMarginChange(margin)
                                    }}
                                    className={`rounded-lg px-3 py-2 text-xs font-bold ${active ? 'bg-stock-green text-white' : 'bg-stock-canvas text-stock-muted hover:bg-stock-soft hover:text-stock-ink'}`}>
                                    {label}
                                </button>
                            )
                        })}
                    </div>
                    <div className="grid gap-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-center">
                        <div className="space-y-4 rounded-xl bg-stock-canvas p-4">
                            <label className="block text-sm font-semibold text-slate-700">
                                <span className="flex items-center justify-between gap-2">
                                    Revenue change <output className="tabular-nums text-stock-green">{revenueChange > 0 ? '+' : ''}{revenueChange}%</output>
                                </span>
                                <input type="range" min={-40} max={40} step={1} value={revenueChange}
                                    onChange={(event) => setRevenueChange(event.target.valueAsNumber)} className="mt-3 w-full accent-stock-green" />
                            </label>
                            <label className="block text-sm font-semibold text-slate-700">
                                <span className="flex items-center justify-between gap-2">
                                    Margin change <output className="tabular-nums text-stock-green">{marginChange > 0 ? '+' : ''}{marginChange} pp</output>
                                </span>
                                <input type="range" min={-15} max={15} step={0.5} value={marginChange}
                                    onChange={(event) => setMarginChange(event.target.valueAsNumber)} className="mt-3 w-full accent-stock-green" />
                            </label>
                        </div>
                        <div className="overflow-hidden rounded-xl border border-stock-line">
                            <table className="w-full text-left text-xs sm:text-sm">
                                <thead className="bg-stock-soft text-xs text-stock-green">
                                    <tr>
                                        <th scope="col" className="px-2 py-2.5 sm:px-3">Metric</th>
                                        <th scope="col" className="px-2 py-2.5 sm:px-3">Reported</th>
                                        <th scope="col" className="px-2 py-2.5 sm:px-3">Scenario</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {rows.map((row) => (
                                        <tr key={row.label}>
                                            <th scope="row" className="px-2 py-3 font-semibold text-stock-ink sm:px-3">{row.label}</th>
                                            <td className="px-2 py-3 tabular-nums text-stock-muted sm:px-3">{row.actual}</td>
                                            <td className="px-2 py-3 font-bold tabular-nums text-stock-green sm:px-3">{row.scenario}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <p className="mt-4 text-xs leading-5 text-slate-500">Scenario operating income uses adjusted revenue multiplied by adjusted operating margin.</p>
                </>
            ) : (
                <p className="mt-2 text-sm text-slate-600">Reported annual revenue and operating income are needed for this scenario.</p>
            )}
        </section>
    )
}

export function FinancialVisuals({ history }: { history: FinancialYear[] }) {
    const baseline = history.find((period) => hasNumber(period.revenue) && period.revenue > 0 && hasNumber(period.operatingIncome))
    const figures = baseline && [
        { label: 'Revenue', amount: baseline.revenue },
        { label: 'Operating income', amount: baseline.operatingIncome },
        { label: 'Free cash flow', amount: baseline.freeCashFlow },
    ]

    return (
        <div className="space-y-5">
            {figures && (
                <div aria-label="Reported annual figures" className="stock-panel grid grid-cols-3 divide-x divide-stock-line py-4 sm:py-5">
                    {figures.map(({ label, amount }) => (
                        <div key={label} className="min-w-0 px-3 sm:px-6">
                            <p className="text-xs font-medium text-stock-muted sm:text-sm">{label}</p>
                            <p className="mt-1.5 break-words text-lg font-bold tracking-tight text-stock-ink sm:text-2xl">{formatAmount(amount, baseline?.currency)}</p>
                            <p className="mt-1 text-xs text-stock-muted">{financialYearLabel(baseline)}</p>
                        </div>
                    ))}
                </div>
            )}
            <AnnualChart history={history} />
            <WhatIfSimulator baseline={baseline} />
        </div>
    )
}
