import Link from 'next/link'
import { ChevronDown, Sparkles, Target } from 'lucide-react'
import { evaluateProfileMatch, HORIZONS, OBJECTIVES, RISK_LEVELS, type InvestorProfile, type ResearchSnapshot } from '@/lib/investor'

const factorStyles = {
    aligned: 'bg-emerald-50 text-emerald-700',
    review: 'bg-amber-50 text-amber-800',
    missing: 'bg-slate-100 text-slate-600',
}

const factorLabels = { aligned: 'Aligned', review: 'Review', missing: 'Data needed' }

export function ProfileMatch({ profile, snapshot, onAsk, asking }: {
    profile: InvestorProfile | null
    snapshot: ResearchSnapshot
    onAsk: () => void
    asking: boolean
}) {
    if (!profile) {
        return (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stock-green/20 bg-stock-soft p-4">
                <div>
                    <h2 className="text-sm font-bold text-slate-900">Profile match</h2>
                    <p className="mt-1 text-sm text-slate-600">See how {snapshot.ticker} aligns with your investing preferences.</p>
                </div>
                <Link href="/profile" className="rounded-lg bg-stock-green px-3 py-2 text-xs font-bold text-white hover:bg-stock-deep">Create profile</Link>
            </section>
        )
    }

    const match = evaluateProfileMatch(profile, snapshot)
    return (
        <section className="stock-panel overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-4 bg-stock-soft p-4 sm:p-5">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-bold text-stock-green">
                        <Target aria-hidden="true" size={17} /> <h2>Profile match</h2>
                    </div>
                    <p className="mt-2 text-lg font-black tracking-tight text-slate-950">{match.label}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                        {OBJECTIVES[profile.objective]} · {RISK_LEVELS[profile.risk]} · {HORIZONS[profile.horizon]}
                    </p>
                </div>
                {match.score !== null && (
                    <div className="shrink-0 text-right">
                        <div className="text-3xl font-black tracking-tight text-stock-green">{match.score}%</div>
                        <p className="mt-1 text-xs text-slate-600">{match.aligned} of {match.evaluated} rules aligned</p>
                    </div>
                )}
            </div>
            <div className="p-4 sm:p-5">
                <details className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                        How this match was calculated
                        <ChevronDown size={16} className="text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <ul className="mt-3 divide-y divide-slate-100">
                        {match.factors.map(({ label, status, detail }) => (
                            <li key={label} className="py-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-sm font-semibold text-slate-800">{label}</span>
                                    <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${factorStyles[status]}`}>
                                        {factorLabels[status]}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs leading-5 text-slate-600">{detail}</p>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                        The score is the share of evaluated rules that align. An objective check and a leverage check are required for a score.
                    </p>
                </details>
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                    <button type="button" onClick={onAsk} disabled={asking}
                        className="inline-flex items-center gap-2 rounded-lg bg-stock-soft px-3 py-2 text-xs font-bold text-stock-green hover:bg-stock-line disabled:opacity-50">
                        <Sparkles size={14} aria-hidden="true" /> Ask DataPulse about my profile
                    </button>
                    <Link href="/profile" className="text-xs font-semibold text-slate-600 hover:underline">Edit profile</Link>
                </div>
            </div>
        </section>
    )
}
