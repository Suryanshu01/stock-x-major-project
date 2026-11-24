'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, ArrowUpRight, Bookmark, ChartNoAxesColumn, FileText, Globe2, KeyRound, Search, Sparkles, UserRound } from 'lucide-react'

import { ApiKeyModal } from '@/components/layout/ApiKeyModal'
import { StockNavigation } from '@/components/layout/StockNavigation'
import { getLocalInferenceId, isInferenceConfigured } from '@/lib/data-store'
import { readInvestorProfile, readWatchlist } from '@/lib/investor-store'

type ResearchTarget = { ticker: string; view?: 'visuals' }

const QUICK_TICKERS = ['AAPL', 'MSFT', 'NVDA', 'RELIANCE', 'TITAN']

function workspaceHref({ ticker, view }: ResearchTarget) {
    return `/workspace/${encodeURIComponent(ticker)}${view ? '?view=visuals' : ''}`
}

const toolCard = 'stock-panel group flex min-w-0 flex-col gap-4 p-5 text-left transition-colors hover:border-stock-green/50 sm:p-6'

export default function Home() {
    const [query, setQuery] = useState('')
    const [showKeyModal, setShowKeyModal] = useState(false)
    const [keyConfigured, setKeyConfigured] = useState(false)
    const [localInference, setLocalInference] = useState(false)
    const [pending, setPending] = useState<ResearchTarget | null>(null)
    const [hasProfile, setHasProfile] = useState(false)
    const [savedCount, setSavedCount] = useState(0)
    const search = useRef<HTMLInputElement>(null)
    const router = useRouter()

    useEffect(() => {
        let active = true
        const restore = () => {
            setKeyConfigured(isInferenceConfigured())
            setHasProfile(Boolean(readInvestorProfile()))
            setSavedCount(readWatchlist().length)
        }
        restore()
        void getLocalInferenceId().then((instanceId) => {
            if (active) setLocalInference(Boolean(instanceId))
        })
        window.addEventListener('storage', restore)
        return () => {
            active = false
            window.removeEventListener('storage', restore)
        }
    }, [])

    useEffect(() => {
        function focusSearch(event: KeyboardEvent) {
            if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey || showKeyModal) return
            const target = event.target
            if (target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable)) return
            event.preventDefault()
            search.current?.focus()
        }
        window.addEventListener('keydown', focusSearch)
        return () => window.removeEventListener('keydown', focusSearch)
    }, [showKeyModal])

    async function openResearch(ticker: string, view?: 'visuals') {
        const cleanTicker = ticker.trim().toUpperCase()
        if (!cleanTicker) return

        const localReady = localInference || Boolean(await getLocalInferenceId())
        if (localReady) setLocalInference(true)
        const target = { ticker: cleanTicker, view }
        if (!localReady && !isInferenceConfigured()) {
            setPending(target)
            setShowKeyModal(true)
            return
        }
        router.push(workspaceHref(target))
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        void openResearch(query.trim() || 'NVDA')
    }

    function refreshKeyStatus() {
        const ready = isInferenceConfigured()
        setKeyConfigured(ready)
        if (ready && pending) {
            router.push(workspaceHref(pending))
            setPending(null)
        }
    }

    return (
        <div className="min-h-screen bg-stock-canvas text-stock-ink">
            <StockNavigation active="research">
                {localInference ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-stock-line bg-white px-3 py-2 text-xs font-semibold text-stock-green">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                        Local Groq
                    </span>
                ) : (
                    <button type="button" onClick={() => { setPending(null); setShowKeyModal(true) }}
                        className="inline-flex items-center gap-2 rounded-lg border border-stock-line bg-white px-3 py-2 text-xs font-bold text-stock-ink transition-colors hover:bg-stock-soft">
                        <KeyRound size={14} aria-hidden="true" /> {keyConfigured ? 'Inference settings' : 'Set API key'}
                    </button>
                )}
            </StockNavigation>

            <main className="stock-container pb-10 pt-5 sm:pb-16 sm:pt-8">
                <section className="stock-hero relative overflow-hidden rounded-[1.55rem] px-5 pb-9 pt-9 text-white sm:px-10 sm:pb-12 sm:pt-12 lg:rounded-[2rem] lg:px-14 lg:pb-14 lg:pt-14">
                    <div className="stock-hero-image">
                        <Image src="/images/research-district.png" alt="" fill priority
                            sizes="(max-width: 767px) 100vw, (max-width: 1375px) 56vw, 740px"
                            className="object-cover object-[65%_43%]" />
                    </div>
                    <div className="relative max-w-[610px] md:w-[66%] lg:w-[60%]">
                        <p className="mb-5 flex items-center gap-2 text-sm font-medium text-[#d7e6d5]">
                            <Globe2 size={16} aria-hidden="true" /> US and Indian equities
                        </p>
                        <h1 className="text-[clamp(2.6rem,5.5vw,4.8rem)] font-semibold leading-[0.99] tracking-[-0.065em]">
                            Research a stock.<br />
                            <span className="text-stock-lime">See where it fits.</span>
                        </h1>
                        <p className="mt-5 max-w-[29rem] text-sm leading-7 text-[#e1ebde] sm:text-base">
                            Build a sourced decision memo, explore reported financials, and see how a company aligns with your investing goals.
                        </p>
                        <form onSubmit={submit} id="search-section" aria-label="Ticker search" className="mt-7 max-w-xl scroll-mt-36">
                            <label className="sr-only" htmlFor="ticker-search">Stock ticker</label>
                            <div className="flex min-h-14 items-center gap-2 rounded-xl border border-white/20 bg-white py-1.5 pl-3.5 pr-1.5 text-stock-ink shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-stock-lime sm:gap-3">
                                <Search size={19} className="shrink-0 text-stock-muted" aria-hidden="true" />
                                <input ref={search} id="ticker-search" name="ticker" autoComplete="off" spellCheck={false}
                                    placeholder="Enter a ticker, e.g. NVDA" value={query}
                                    onChange={(event) => setQuery(event.target.value.toUpperCase())}
                                    className="min-w-0 flex-1 bg-transparent text-sm font-medium placeholder:text-stock-muted focus:outline-none sm:text-base" />
                                <kbd className="hidden shrink-0 rounded border border-stock-line bg-stock-canvas px-1.5 text-xs text-stock-muted sm:inline">/</kbd>
                                <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-stock-lime px-3.5 py-3 text-sm font-bold text-stock-ink transition-colors hover:bg-[#bbeb62] sm:px-5">
                                    Analyze <ArrowRight size={16} aria-hidden="true" />
                                </button>
                            </div>
                        </form>
                        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Example tickers">
                            <span className="mr-1 text-xs font-medium text-[#d1e1d0]">Try a ticker</span>
                            {QUICK_TICKERS.map((ticker) => (
                                <button key={ticker} type="button" onClick={() => void openResearch(ticker)}
                                    className="rounded-md border border-white/25 bg-white/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold tracking-wide text-white transition-colors hover:border-stock-lime hover:text-stock-lime">
                                    {ticker}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="mt-9 sm:mt-11" aria-labelledby="research-tools">
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                        <h2 id="research-tools" className="text-2xl font-bold tracking-[-0.045em] sm:text-3xl">Research tools</h2>
                        <p className="text-xs font-medium text-stock-muted sm:text-sm">Reported financials from FMP · Sources from Tavily</p>
                    </div>
                    <div className="grid gap-3 md:grid-cols-3">
                        <Link href="/profile" className={toolCard}>
                            <div className="flex items-center justify-between gap-3">
                                <span className="rounded-xl bg-stock-soft p-2.5 text-stock-green"><UserRound size={21} aria-hidden="true" /></span>
                                <ArrowUpRight size={18} className="text-stock-muted transition-colors group-hover:text-stock-green" aria-hidden="true" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold tracking-tight">{hasProfile ? 'Your investor profile' : 'Investor profile'}</h3>
                                <p className="mt-1 text-sm leading-6 text-stock-muted">Set your goals and risk preferences to see the evidence behind each research match.</p>
                            </div>
                        </Link>
                        <button type="button" className={toolCard} onClick={() => void openResearch('AAPL', 'visuals')}>
                            <div className="flex w-full items-center justify-between gap-3">
                                <span className="rounded-xl bg-stock-soft p-2.5 text-stock-green"><ChartNoAxesColumn size={21} aria-hidden="true" /></span>
                                <ArrowUpRight size={18} className="text-stock-muted transition-colors group-hover:text-stock-green" aria-hidden="true" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold tracking-tight">Financial visuals</h3>
                                <p className="mt-1 text-sm leading-6 text-stock-muted">Open AAPL’s annual ratios and test changes to revenue and operating margin.</p>
                            </div>
                        </button>
                        <Link href="/watchlist" className={toolCard}>
                            <div className="flex items-center justify-between gap-3">
                                <span className="rounded-xl bg-stock-soft p-2.5 text-stock-green"><Bookmark size={21} aria-hidden="true" /></span>
                                <ArrowUpRight size={18} className="text-stock-muted transition-colors group-hover:text-stock-green" aria-hidden="true" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold tracking-tight">Watchlist</h3>
                                <p className="mt-1 text-sm leading-6 text-stock-muted">
                                    {savedCount ? `${savedCount} ${savedCount === 1 ? 'company' : 'companies'} saved. Compare ratios and profile matches side by side.` : 'Save the companies you research and compare their reported ratios side by side.'}
                                </p>
                            </div>
                        </Link>
                    </div>
                </section>

                <section className="mt-5 grid gap-4 rounded-2xl border border-stock-line bg-stock-soft px-5 py-4 text-sm leading-6 text-stock-ink sm:grid-cols-2 sm:px-6" aria-label="Workspace features">
                    <div className="flex items-start gap-3">
                        <FileText className="mt-0.5 shrink-0 text-stock-green" size={19} aria-hidden="true" />
                        <p><strong>Decision memo</strong> with sources and an editable Word export.</p>
                    </div>
                    <div className="flex items-start gap-3">
                        <Sparkles className="mt-0.5 shrink-0 text-stock-green" size={19} aria-hidden="true" />
                        <p><strong>DataPulse Q&amp;A</strong> for follow-up questions about the company.</p>
                    </div>
                </section>
            </main>

            <ApiKeyModal isOpen={showKeyModal && !localInference} initialTicker={pending?.ticker}
                onClose={() => { setShowKeyModal(false); setPending(null) }} onSave={refreshKeyStatus} />
        </div>
    )
}
