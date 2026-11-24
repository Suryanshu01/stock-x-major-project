'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, Bookmark, Check, ChevronRight, Target } from 'lucide-react'
import { ResearchShell } from '@/components/research/ResearchShell'
import {
    DEFAULT_PROFILE, HORIZONS, MARKETS, OBJECTIVES, RISK_LEVELS,
    rankResearch, researchPriorities, researchStarters,
    type InvestorProfile, type ResearchSnapshot,
} from '@/lib/investor'
import { readInvestorProfile, readWatchlist, saveInvestorProfile } from '@/lib/investor-store'

const inputStyle = 'mt-2 w-full rounded-xl border border-stock-line bg-stock-canvas px-3 py-3 text-sm text-stock-ink outline-none focus:border-stock-green focus:bg-white focus:ring-2 focus:ring-stock-green/20'

function Field({ label, value, options, onChange }: {
    label: string
    value: string
    options: Record<string, string>
    onChange: (value: string) => void
}) {
    return (
        <label className="block text-sm font-semibold text-slate-800">
            {label}
            <select className={inputStyle} value={value} onChange={(event) => onChange(event.target.value)}>
                {Object.entries(options).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
            </select>
        </label>
    )
}

export default function ProfilePage() {
    const [draft, setDraft] = useState<InvestorProfile>(DEFAULT_PROFILE)
    const [profile, setProfile] = useState<InvestorProfile | null>(null)
    const [watchlist, setWatchlist] = useState<ResearchSnapshot[]>([])
    const [notice, setNotice] = useState('')
    const [saveError, setSaveError] = useState(false)

    useEffect(() => {
        const restore = () => {
            const savedProfile = readInvestorProfile()
            if (savedProfile) setDraft(savedProfile)
            setProfile(savedProfile)
            setWatchlist(readWatchlist())
        }
        restore()
        window.addEventListener('storage', restore)
        return () => window.removeEventListener('storage', restore)
    }, [])

    function edit<FieldName extends keyof InvestorProfile>(field: FieldName, value: InvestorProfile[FieldName]) {
        setDraft((current) => ({ ...current, [field]: value }))
        setNotice('')
    }

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const updated = { ...draft, name: draft.name.trim() }
        const saved = saveInvestorProfile(updated)
        setSaveError(!saved)
        setNotice(saved ? 'Profile saved' : 'Your browser could not save this profile.')
        if (saved) {
            setDraft(updated)
            setProfile(updated)
        }
    }

    const preferences = profile ?? draft
    const priorities = researchPriorities(preferences)
    const starters = researchStarters(preferences)
    const recommendations = profile ? rankResearch(profile, watchlist) : []

    return (
        <ResearchShell active="profile">
            <div className="mb-6 sm:mb-8">
                <h1 className="break-words text-3xl font-semibold leading-tight tracking-[-0.04em] text-stock-ink sm:text-5xl">
                    {profile?.name ? `${profile.name}’s investor profile` : 'Investor profile'}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-stock-muted sm:text-base">
                    Choose what matters to you and see how the stocks you research align with your goals.
                </p>
            </div>

            <div className="grid items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
                <form onSubmit={save} aria-labelledby="profile-preferences" className="stock-panel space-y-5 p-5 sm:p-7">
                    <h2 id="profile-preferences" className="text-xl font-bold tracking-tight text-stock-ink">Investing preferences</h2>
                    <label className="block text-sm font-semibold text-slate-800">
                        Name <span className="font-normal text-slate-500">(optional)</span>
                        <input className={inputStyle} type="text" maxLength={40} value={draft.name} autoComplete="off"
                            onChange={(event) => edit('name', event.target.value)} placeholder="Your name" />
                    </label>
                    <Field label="Investing objective" value={draft.objective} options={OBJECTIVES}
                        onChange={(value) => edit('objective', value as InvestorProfile['objective'])} />
                    <fieldset>
                        <legend className="mb-2 text-sm font-semibold text-slate-800">Risk tolerance</legend>
                        <div className="grid grid-cols-3 gap-2">
                            {(Object.entries(RISK_LEVELS) as [InvestorProfile['risk'], string][]).map(([level, label]) => (
                                <label key={level} className={`cursor-pointer rounded-xl border px-2 py-3 text-center text-xs font-semibold focus-within:ring-2 focus-within:ring-stock-green sm:text-sm ${draft.risk === level
                                    ? 'border-stock-green bg-stock-soft text-stock-green'
                                    : 'border-stock-line bg-white text-stock-muted hover:bg-stock-canvas'}`}>
                                    <input className="sr-only" type="radio" name="risk" value={level} checked={draft.risk === level}
                                        onChange={() => edit('risk', level)} />
                                    {label}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Time horizon" value={draft.horizon} options={HORIZONS}
                            onChange={(value) => edit('horizon', value as InvestorProfile['horizon'])} />
                        <Field label="Market preference" value={draft.market} options={MARKETS}
                            onChange={(value) => edit('market', value as InvestorProfile['market'])} />
                    </div>
                    <div className="flex flex-wrap items-center gap-4 pt-1">
                        <button type="submit" className="rounded-xl bg-stock-green px-5 py-3 text-sm font-bold text-white hover:bg-stock-deep">
                            Save profile
                        </button>
                        {notice && (
                            <p role="status" className={`flex items-center gap-1.5 text-sm font-medium ${saveError ? 'text-red-700' : 'text-emerald-700'}`}>
                                {!saveError && <Check size={16} aria-hidden="true" />}{notice}
                            </p>
                        )}
                    </div>
                    <p className="text-xs text-slate-500">Your profile is saved in this browser.</p>
                </form>

                <section aria-labelledby="research-plan" className="rounded-2xl bg-stock-deep p-5 text-white shadow-sm sm:p-7">
                    <div className="flex items-center gap-2">
                        <Target className="shrink-0 text-stock-lime" size={20} aria-hidden="true" />
                        <h2 id="research-plan" className="text-xl font-bold tracking-tight">Research priorities</h2>
                    </div>
                    <p className="mt-2 text-sm text-[#d6e5d8]">{OBJECTIVES[preferences.objective]} · {RISK_LEVELS[preferences.risk]} · {HORIZONS[preferences.horizon]}</p>
                    <ul className="my-5 space-y-2.5">
                        {priorities.map((priority) => (
                            <li key={priority} className="flex items-start gap-2 rounded-lg bg-white/5 p-3 text-sm leading-6 text-white">
                                <ChevronRight className="mt-1 shrink-0 text-stock-lime" size={16} aria-hidden="true" />{priority}
                            </li>
                        ))}
                    </ul>
                    <div className="border-t border-white/15 pt-5">
                        <h3 className="text-sm font-bold">Starting tickers</h3>
                        <p className="mt-1 text-xs leading-5 text-[#d6e5d8]">Based on your objective and market preference.</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {starters.map((ticker) => (
                                <Link key={ticker} href={`/workspace/${encodeURIComponent(ticker)}`}
                                    className="inline-flex items-center gap-2 rounded-lg bg-stock-lime px-3 py-2 font-mono text-xs font-bold text-stock-ink hover:bg-[#bbeb62]">
                                    {ticker}<ArrowRight size={13} aria-hidden="true" />
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            </div>

            <section className="mt-8" aria-labelledby="profile-recommendations">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 id="profile-recommendations" className="text-xl font-bold tracking-tight">Ranked research matches</h2>
                    <Link href="/watchlist" className="text-sm font-semibold text-stock-green hover:underline">Open watchlist</Link>
                </div>
                {recommendations.length ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {recommendations.map(({ snapshot, match }) => (
                            <Link key={snapshot.ticker} href={`/workspace/${encodeURIComponent(snapshot.ticker)}`}
                                className="stock-panel p-4 transition-colors hover:border-stock-green/40 sm:p-5">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <span className="text-xs font-bold text-stock-green">{snapshot.ticker}</span>
                                        <h3 className="mt-1 font-semibold">{snapshot.company}</h3>
                                    </div>
                                    {match.score !== null && <span className="rounded-lg bg-stock-soft px-2 py-1 text-sm font-black text-stock-green">{match.score}%</span>}
                                </div>
                                <p className="mt-3 text-sm text-slate-600">{match.label}</p>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="flex items-start gap-3 rounded-2xl border border-dashed border-stock-green/30 bg-white p-5 text-sm leading-6 text-stock-muted">
                        <Bookmark className="mt-1 shrink-0 text-stock-green" size={17} aria-hidden="true" />
                        Save your profile and add an analyzed stock to your watchlist to see ranked matches.
                    </div>
                )}
                <p className="mt-4 text-xs leading-5 text-slate-500">
                    Matches use annual figures and a transparent research rubric. Scores describe rule alignment.
                    {' '}<a href="https://www.investor.gov/introduction-investing/getting-started/asset-allocation" target="_blank" rel="noreferrer" className="text-stock-green hover:underline">Investor.gov on risk and time horizon</a>
                </p>
            </section>
        </ResearchShell>
    )
}
