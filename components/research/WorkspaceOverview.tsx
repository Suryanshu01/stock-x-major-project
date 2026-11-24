import { financialYearLabel, formatAmount, formatPercent } from '@/lib/financial-metrics'
import type { WorkspaceSession } from '@/lib/workspace'

export function WorkspaceOverview({ workspace }: { workspace: WorkspaceSession }) {
    const { company, sector } = workspace.memo.company_snapshot
    const { market } = workspace.coverageStatus
    const year = workspace.financialHistory?.[0]
    const metrics = [
        { label: 'Revenue', value: formatAmount(year?.revenue, year?.currency) },
        { label: 'Operating margin', value: formatPercent(year?.operatingProfitMargin) },
        { label: 'Indexed sources', value: workspace.sourceSummary.sourceCount.toLocaleString('en') },
    ]

    return (
        <section className="mb-5 grid gap-6 rounded-[1.55rem] bg-stock-deep p-5 text-white sm:p-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-10">
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#d6e5d8]">
                    <span className="rounded-md bg-stock-lime px-2.5 py-1 font-mono text-stock-ink">{workspace.ticker}</span>
                    <span>{market === 'unknown' || !market ? 'Market unconfirmed' : market.toUpperCase()}</span>
                </div>
                <h1 className="mt-3 break-words text-3xl font-semibold leading-[1.05] tracking-[-0.045em] sm:text-5xl">{company || workspace.ticker}</h1>
                {sector && <p className="mt-2 text-sm text-[#d6e5d8]">{sector}</p>}
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 sm:p-5">
                <p className="mb-3 text-xs font-semibold text-[#d6e5d8]">{year ? financialYearLabel(year) : 'Research coverage'}</p>
                <dl className="grid grid-cols-3 gap-2 sm:gap-5">
                    {metrics.map(({ label, value }) => (
                        <div key={label} className="min-w-0">
                            <dt className="text-[11px] leading-4 text-[#d6e5d8] sm:text-xs">{label}</dt>
                            <dd className="mt-1 break-words text-lg font-semibold leading-tight tracking-tight text-white sm:text-2xl">{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    )
}
