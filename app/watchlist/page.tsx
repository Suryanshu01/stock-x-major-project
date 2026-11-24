'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Bookmark, Columns3, Search, Trash2 } from 'lucide-react'
import { ResearchShell } from '@/components/research/ResearchShell'
import { CHART_METRICS, financialYearLabel, formatMultiple, formatPercent } from '@/lib/financial-metrics'
import { rankResearch, type InvestorProfile, type ResearchSnapshot } from '@/lib/investor'
import { readInvestorProfile, readWatchlist, removeWatchlistItem } from '@/lib/investor-store'

export default function WatchlistPage() {
    const [snapshots, setSnapshots] = useState<ResearchSnapshot[]>([])
    const [profile, setProfile] = useState<InvestorProfile | null>(null)
    const [selected, setSelected] = useState<string[]>([])
    const [notice, setNotice] = useState('')

    useEffect(() => {
        const restore = () => {
            const saved = readWatchlist()
            setSnapshots(saved)
            setSelected((current) => current.filter((ticker) => saved.some((item) => item.ticker === ticker)))
            setProfile(readInvestorProfile())
        }
        restore()
        setSelected(readWatchlist().slice(0, 2).map((item) => item.ticker))
        window.addEventListener('storage', restore)
        return () => window.removeEventListener('storage', restore)
    }, [])

    function remove(ticker: string) {
        if (!removeWatchlistItem(ticker)) {
            setNotice('Your browser could not update the watchlist.')
            return
        }
        setSnapshots(readWatchlist())
        setSelected((current) => current.filter((symbol) => symbol !== ticker))
        setNotice(`${ticker} removed`)
    }

    function toggleCompare(ticker: string) {
        setSelected((current) => current.includes(ticker)
            ? current.filter((symbol) => symbol !== ticker)
            : current.length < 3 ? [...current, ticker] : current)
    }

    const ranked = profile ? rankResearch(profile, snapshots) : snapshots.map((snapshot) => ({ snapshot, match: null }))
    const comparison = selected
        .map((ticker) => ranked.find(({ snapshot }) => snapshot.ticker === ticker))
        .filter((entry): entry is (typeof ranked)[number] => Boolean(entry))

    return (
        <ResearchShell active="watchlist">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
                <div>
                    <h1 className="text-3xl font-semibold leading-tight tracking-[-0.04em] text-stock-ink sm:text-5xl">Research watchlist</h1>
                    <p className="mt-2 text-sm leading-6 text-stock-muted sm:text-base">Compare the latest annual ratios and profile matches for stocks you’ve saved.</p>
                </div>
                <Link href="/#search-section" className="inline-flex items-center gap-2 rounded-xl bg-stock-green px-4 py-2.5 text-sm font-bold text-white hover:bg-stock-deep">
                    <Search size={16} aria-hidden="true" /> Analyze a stock
                </Link>
            </div>

            {notice && <p role="status" className="mb-3 text-sm text-slate-600">{notice}</p>}
            {ranked.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {ranked.map(({ snapshot, match }) => (
                        <article key={snapshot.ticker} className={`stock-panel p-4 sm:p-5 ${selected.includes(snapshot.ticker) ? 'border-stock-green/35' : ''}`}>
                            <div className="flex items-start justify-between gap-2">
                                <Link href={`/workspace/${encodeURIComponent(snapshot.ticker)}`}
                                    className="min-w-0 text-sm font-bold text-slate-900 hover:text-stock-green">
                                    <span className="inline-flex items-center gap-1 rounded-md bg-stock-soft px-2 py-1 font-mono text-xs font-bold text-stock-green">{snapshot.ticker} <ArrowUpRight size={13} aria-hidden="true" /></span>
                                    <h2 className="mt-2 break-words text-base">{snapshot.company}</h2>
                                </Link>
                                <button type="button" aria-label={`Remove ${snapshot.ticker}`} onClick={() => remove(snapshot.ticker)}
                                    className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700">
                                    <Trash2 size={16} aria-hidden="true" />
                                </button>
                            </div>
                            {snapshot.sector && <p className="mt-2 text-xs text-slate-600">{snapshot.sector}</p>}
                            <p className="mt-1 text-xs text-slate-500">
                                Saved {new Date(snapshot.capturedAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </p>
                            {match && <p className="mt-3 text-sm font-semibold text-stock-green">
                                {match.score === null ? match.label : `${match.score}% profile match`}
                            </p>}
                            <label className="mt-4 flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-stock-canvas px-2.5 py-2 text-sm font-medium text-stock-ink">
                                <input type="checkbox" checked={selected.includes(snapshot.ticker)}
                                    disabled={!selected.includes(snapshot.ticker) && comparison.length >= 3}
                                    onChange={() => toggleCompare(snapshot.ticker)} className="h-4 w-4 accent-stock-green" />
                                Compare {snapshot.ticker}
                            </label>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="stock-panel flex items-start gap-4 p-5 sm:p-7">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-stock-soft text-stock-green"><Bookmark size={18} aria-hidden="true" /></div>
                    <div>
                        <h2 className="font-bold text-stock-ink">No saved companies yet</h2>
                        <p className="mt-1 text-sm leading-6 text-stock-muted">Open a company workspace and select Save to watchlist.</p>
                    </div>
                </div>
            )}

            {ranked.length > 0 && (
                <section className="stock-panel mt-6 p-4 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Columns3 size={20} className="shrink-0 text-stock-green" aria-hidden="true" />
                            <h2 className="text-xl font-bold tracking-tight">Compare companies</h2>
                        </div>
                        <span className="rounded-md bg-stock-soft px-2 py-1 text-xs font-semibold text-stock-green">{comparison.length} of 3 selected</span>
                    </div>
                    {comparison.length >= 2 ? (
                        <>
                            <p className="mt-1 text-sm leading-6 text-slate-600">Each column uses the latest fiscal year in its saved snapshot.</p>
                            <div role="region" aria-label="Company comparison table" tabIndex={0} className="mt-4 overflow-x-auto rounded-xl border border-stock-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-stock-green">
                                <table className="w-full min-w-[17rem] text-left text-xs sm:text-sm">
                                    <thead className="bg-stock-soft">
                                        <tr>
                                            <th scope="col" className="p-3 text-xs font-bold text-stock-muted">Metric</th>
                                            {comparison.map(({ snapshot }) => (
                                                <th key={snapshot.ticker} scope="col" className="p-3 font-bold text-stock-ink">
                                                    {snapshot.ticker}
                                                    <span className="block text-xs font-medium text-slate-500">{financialYearLabel(snapshot.financialHistory[0])}</span>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {profile && (
                                            <tr>
                                                <th scope="row" className="p-3 font-semibold text-slate-700">Profile match</th>
                                                {comparison.map(({ snapshot, match }) => (
                                                    <td key={snapshot.ticker} className="p-3 font-bold text-stock-green">
                                                        {match?.score === null || match?.score === undefined ? '—' : `${match.score}%`}
                                                    </td>
                                                ))}
                                            </tr>
                                        )}
                                        {CHART_METRICS.map(({ key, label, unit }) => (
                                            <tr key={key}>
                                                <th scope="row" className="p-3 font-semibold text-slate-700">{label}</th>
                                                {comparison.map(({ snapshot }) => {
                                                    const value = snapshot.financialHistory[0]?.[key]
                                                    return <td key={snapshot.ticker} className="p-3 tabular-nums text-slate-800">
                                                        {unit === 'percent' ? formatPercent(value) : formatMultiple(value)}
                                                    </td>
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <p className="mt-3 text-sm text-slate-600">Select two or three saved companies to compare them.</p>
                    )}
                    {!profile && <Link href="/profile" className="mt-4 inline-block text-sm font-semibold text-stock-green hover:underline">Create a profile to rank saved companies</Link>}
                </section>
            )}
        </ResearchShell>
    )
}
