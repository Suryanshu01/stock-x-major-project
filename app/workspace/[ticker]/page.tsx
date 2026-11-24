'use client'

import { useEffect, useState, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import {
    ArrowUpRight,
    Download,
    RefreshCw,
    ShieldAlert,
    Sparkles,
    Send,
    MessageSquare,
    ExternalLink,
    ChevronDown,
    ChevronUp,
    HelpCircle,
    Trash2,
    FileText,
    Bookmark,
    ChartNoAxesColumn,
} from 'lucide-react'

import { ApiKeyModal } from '@/components/layout/ApiKeyModal'
import { StockNavigation } from '@/components/layout/StockNavigation'
import { FinancialVisuals } from '@/components/research/FinancialVisuals'
import { ProfileMatch } from '@/components/research/ProfileMatch'
import { WorkspaceOverview } from '@/components/research/WorkspaceOverview'
import { errorMessage } from '@/lib/errors'
import {
    clearWorkspaceSession,
    getBrowserInference,
    getLocalInferenceId,
    getWorkspaceSession,
    isInferenceConfigured,
    saveWorkspaceSession,
} from '@/lib/data-store'
import { profileQuestion, snapshotWorkspace, type InvestorProfile } from '@/lib/investor'
import { readInvestorProfile, readWatchlist, removeWatchlistItem, upsertWatchlistItem } from '@/lib/investor-store'
import type { QAInteraction, WorkspacePayload, WorkspaceSession } from '@/lib/workspace'

const LOADING_STAGES = [
    'Finding financial data and public sources',
    'Reviewing annual statements and key ratios',
    'Writing the decision memo',
    'Preparing suggested questions for DataPulse',
]

function Section({
    title,
    summary,
    bullets,
}: {
    title: string
    summary: string
    bullets: string[]
}) {
    return (
        <section className="stock-panel p-5 sm:p-7">
            <h3 className="mb-3 text-base font-bold tracking-tight text-stock-ink">{title}</h3>
            <p className="text-sm leading-relaxed text-slate-700 mb-4 font-medium">{summary}</p>
            <div className="space-y-2.5">
                {bullets.map((bullet, index) => (
                    <div key={index} className="flex gap-3 text-xs sm:text-sm leading-relaxed text-slate-600">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-stock-green" />
                        <span>{bullet}</span>
                    </div>
                ))}
            </div>
        </section>
    )
}

function QAInteractionCard({
    interaction,
    onAskFollowup,
}: {
    interaction: QAInteraction
    onAskFollowup: (q: string) => void
}) {
    const [showEvidence, setShowEvidence] = useState(false)

    return (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4 hover:border-slate-300 transition-all">
            {/* Question */}
            <div className="border-b border-slate-100 pb-3">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                    <span className="flex items-center gap-1.5 text-stock-green font-semibold text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-stock-green" />
                        Investor Query
                    </span>
                    <span>{interaction.timestamp}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                    {interaction.question}
                </h3>
            </div>

            {/* Answer */}
            <div className="text-xs sm:text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {interaction.answer}
            </div>

            {/* Evidence & Sources drawer */}
            {interaction.evidence_used && interaction.evidence_used.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                    <button
                        onClick={() => setShowEvidence(!showEvidence)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 transition-colors"
                    >
                        <span>{interaction.evidence_used.length} Filing Sources Cited</span>
                        {showEvidence ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                        )}
                    </button>

                    {showEvidence && (
                        <div className="mt-3 space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
                            {interaction.evidence_used.map((ev, i) => (
                                <div key={i} className="text-xs text-slate-600 pb-2 border-b border-slate-200/60 last:border-b-0 last:pb-0">
                                    <div className="font-semibold text-slate-900">{ev.title}</div>
                                    <div className="text-slate-500 mt-0.5">{ev.reason}</div>
                                    {ev.url && (
                                        <a
                                            href={ev.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-stock-green hover:underline inline-flex items-center gap-1 mt-1 text-[11px]"
                                        >
                                            <span>View Filing</span>
                                            <ExternalLink className="w-3 h-3" />
                                        </a>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Follow-up Question Suggestions */}
            {interaction.suggested_followups && interaction.suggested_followups.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                    <div className="text-[11px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                        Suggested Follow-Up
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {interaction.suggested_followups.map((fu, idx) => (
                            <button
                                key={idx}
                                onClick={() => onAskFollowup(fu)}
                                className="text-left text-xs bg-slate-50 hover:bg-stock-green/10 hover:text-stock-green hover:border-stock-green/30 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-full transition-all cursor-pointer"
                            >
                                {fu}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

export default function WorkspacePage({ params }: { params: { ticker: string } }) {
    const rawTicker = params.ticker ? decodeURIComponent(params.ticker) : ''
    const ticker = rawTicker.toUpperCase().trim()
    const searchParams = useSearchParams()
    const view = searchParams.get('view') === 'visuals' ? 'visuals' : 'research'

    const [loading, setLoading] = useState(true)
    const [loadingStage, setLoadingStage] = useState(0)
    const [workspace, setWorkspace] = useState<WorkspaceSession | null>(null)
    const [error, setError] = useState('')
    const [showKeyModal, setShowKeyModal] = useState(false)
    const [localInference, setLocalInference] = useState(false)
    const [exporting, setExporting] = useState(false)
    const [exportError, setExportError] = useState('')
    const [clearingHistory, setClearingHistory] = useState(false)
    const [profile, setProfile] = useState<InvestorProfile | null>(null)
    const [watched, setWatched] = useState(false)
    const [watchlistNotice, setWatchlistNotice] = useState('')

    // DataPulse Agent state
    const [questionInput, setQuestionInput] = useState('')
    const [qaLoading, setQaLoading] = useState(false)
    const [qaError, setQaError] = useState('')
    const [suggestingQuestions, setSuggestingQuestions] = useState(false)
    const qaBottomRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const restore = () => {
            setProfile(readInvestorProfile())
            setWatched(readWatchlist().some((item) => item.ticker === ticker))
        }
        restore()
        setWatchlistNotice('')
        setExportError('')
        window.addEventListener('storage', restore)
        return () => window.removeEventListener('storage', restore)
    }, [ticker])

    function changeView(nextView: typeof view) {
        const url = new URL(window.location.href)
        if (nextView === 'visuals') url.searchParams.set('view', nextView)
        else url.searchParams.delete('view')
        window.history.replaceState(null, '', url)
    }

    function toggleWatchlist() {
        if (!workspace) return
        const exists = readWatchlist().some((item) => item.ticker === workspace.ticker)
        const success = exists
            ? removeWatchlistItem(workspace.ticker)
            : upsertWatchlistItem(snapshotWorkspace(workspace))
        if (success) setWatched(!exists)
        setWatchlistNotice(success
            ? `${workspace.ticker} ${exists ? 'removed from' : 'saved to'} your watchlist`
            : 'Your browser could not update the watchlist.')
    }

    useEffect(() => {
        if (!ticker) {
            setError('Ticker parameter is required')
            setLoading(false)
            return
        }

        let cancelled = false
        let timer: number | undefined
        setLoading(true)
        setError('')
        setLoadingStage(0)
        setWorkspace(null)

        const run = async () => {
            try {
                const localInstanceId = (await getLocalInferenceId()) ?? undefined
                if (cancelled) return
                setLocalInference(Boolean(localInstanceId))
                const cached = getWorkspaceSession(ticker)
                if (cached && cached.localInstanceId === localInstanceId) {
                    setWorkspace(cached)
                    return
                }

                if (!localInstanceId && !isInferenceConfigured()) {
                    setShowKeyModal(true)
                    setError('Please configure your inference provider & API key to analyze this stock.')
                    return
                }

                timer = window.setInterval(() => {
                    setLoadingStage((curr) => (curr < LOADING_STAGES.length - 1 ? curr + 1 : curr))
                }, 2200)
                const response = await fetch('/api/analyze', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ticker, ...(localInstanceId ? {} : getBrowserInference()) }),
                })
                const payload = await response.json()
                if (!response.ok || !payload.success) {
                    throw new Error(payload.error || 'Unable to create workspace')
                }
                if (cancelled) return

                const nextWorkspace: WorkspaceSession = {
                    ...(payload as WorkspacePayload),
                    ticker,
                    localInstanceId,
                    qaHistory: [],
                    suggestedQuestions: payload.suggestedQuestions || [
                        `What are the key stock market catalysts and earnings drivers for ${ticker}?`,
                        `How do current valuation multiples (P/E, EV/EBITDA) compare to sector peers?`,
                        `What is the risk-reward profile and downside risk for investors holding ${ticker}?`,
                        `How sustainable are ${ticker}'s operating margins and free cash flow generation?`,
                        `What is management's guidance on revenue growth, Capex, and shareholder returns?`,
                    ],
                }
                setWorkspace(nextWorkspace)
                saveWorkspaceSession(ticker, nextWorkspace)
            } catch (caughtError: unknown) {
                if (!cancelled) {
                    setError(errorMessage(caughtError, 'Unable to create workspace'))
                    clearWorkspaceSession(ticker)
                }
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
                window.clearInterval(timer)
            }
        }

        void run()

        return () => {
            cancelled = true
            window.clearInterval(timer)
        }
    }, [ticker])

    const refreshKeyStatus = () => {
        if (isInferenceConfigured() && !workspace) {
            window.location.reload()
        }
    }

    async function handleAskQuestion(queryToAsk?: string) {
        const query = (queryToAsk || questionInput).trim()
        if (!workspace || !query || qaLoading || clearingHistory || suggestingQuestions) return

        setQaLoading(true)
        setQaError('')
        setQuestionInput('')

        try {
            const response = await fetch('/api/qa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    workspaceId: workspace.workspaceId,
                    question: query,
                    chatHistory: (workspace.qaHistory || []).map((h) => ({
                        question: h.question,
                        answer: h.answer,
                    })),
                    ...(localInference ? {} : getBrowserInference()),
                }),
            })

            const data = await response.json()
            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Failed to get answer from DataPulse Agent')
            }

            const interaction = data.interaction || data
            const newInteraction: QAInteraction = {
                id: data.interactionId || `qa-${Date.now()}`,
                question: query,
                answer: interaction.answer || '',
                evidence_used: interaction.evidence_used || [],
                suggested_followups: interaction.suggested_followups || [],
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }

            const nextWorkspace: WorkspaceSession = {
                ...workspace,
                qaHistory: [...(workspace.qaHistory || []), newInteraction],
            }
            setWorkspace(nextWorkspace)
            saveWorkspaceSession(ticker, nextWorkspace)

            setTimeout(() => {
                qaBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
            }, 100)
        } catch (caughtError: unknown) {
            setQaError(errorMessage(caughtError, 'DataPulse query failed'))
        } finally {
            setQaLoading(false)
        }
    }

    async function handleRefreshSuggestions() {
        if (!workspace || suggestingQuestions || qaLoading || clearingHistory) return
        setSuggestingQuestions(true)
        setQaError('')
        try {
            const response = await fetch('/api/qa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    workspaceId: workspace.workspaceId,
                    action: 'suggest',
                    ...(localInference ? {} : getBrowserInference()),
                }),
            })
            const data = await response.json()
            if (!response.ok || !data.success) {
                throw new Error(data.error || 'Failed to refresh suggested questions')
            }
            if (Array.isArray(data.suggestedQuestions)) {
                const nextWorkspace: WorkspaceSession = {
                    ...workspace,
                    suggestedQuestions: data.suggestedQuestions,
                }
                setWorkspace(nextWorkspace)
                saveWorkspaceSession(ticker, nextWorkspace)
            }
        } catch (caughtError: unknown) {
            setQaError(errorMessage(caughtError, 'Failed to refresh suggested questions'))
        } finally {
            setSuggestingQuestions(false)
        }
    }

    async function clearHistory() {
        if (!workspace || qaLoading || clearingHistory || exporting || suggestingQuestions) return
        setClearingHistory(true)
        setQaError('')
        try {
            const response = await fetch('/api/qa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workspaceId: workspace.workspaceId, action: 'clear' }),
            })
            const payload = await response.json()
            if (!response.ok || !payload.success) {
                throw new Error(payload.error || 'Failed to clear conversation history')
            }
            const nextWorkspace = { ...workspace, qaHistory: [] }
            setWorkspace(nextWorkspace)
            saveWorkspaceSession(ticker, nextWorkspace)
        } catch (caughtError: unknown) {
            setQaError(errorMessage(caughtError, 'Failed to clear conversation history'))
        } finally {
            setClearingHistory(false)
        }
    }

    async function exportWorkspace() {
        if (!workspace) return
        setExporting(true)
        setExportError('')
        try {
            const response = await fetch('/api/export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workspaceId: workspace.workspaceId }),
            })
            if (!response.ok) {
                const payload = await response.json()
                throw new Error(payload.error || 'Export failed')
            }

            const blob = await response.blob()
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `stockx-${ticker.toLowerCase()}-research-report.docx`
            link.click()
            window.URL.revokeObjectURL(url)
        } catch (caughtError: unknown) {
            setExportError(errorMessage(caughtError, 'Export failed'))
        } finally {
            setExporting(false)
        }
    }

    return (
        <div className="min-h-screen bg-stock-canvas text-stock-ink">
            <StockNavigation active="research">
                {localInference ? (
                    <span className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-stock-line bg-white px-2.5 text-xs font-semibold text-stock-green sm:px-3">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" /> Local Groq
                    </span>
                ) : (
                    <button type="button" onClick={() => setShowKeyModal(true)}
                        className="h-9 rounded-lg border border-stock-line bg-white px-2.5 text-xs font-semibold text-stock-ink hover:bg-stock-soft sm:px-3">
                        Inference
                    </button>
                )}
                <button type="button" onClick={exportWorkspace} aria-label={exporting ? 'Exporting DOCX' : 'Export DOCX'}
                    disabled={!workspace || exporting || clearingHistory || qaLoading}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-stock-green px-2.5 text-xs font-bold text-white transition-colors hover:bg-stock-deep disabled:opacity-40 sm:px-3">
                    <Download size={14} aria-hidden="true" />
                    {exporting ? 'Exporting…' : <><span className="hidden md:inline">Export</span> DOCX</>}
                </button>
            </StockNavigation>

            <main className="stock-container pb-16 pt-5 sm:pt-8">
                {/* Loading State */}
                {loading && (
                    <section className="stock-panel mx-auto my-8 max-w-xl p-6 sm:p-10" aria-busy="true">
                        <div className="w-12 h-12 rounded-2xl bg-stock-green/10 text-stock-green flex items-center justify-center mx-auto mb-5">
                            <RefreshCw className="w-6 h-6 animate-spin" />
                        </div>
                        <h1 className="mb-6 text-center text-2xl font-bold tracking-tight">Researching {ticker}</h1>
                        <div className="mx-auto max-w-sm space-y-3 rounded-xl bg-stock-canvas p-4">
                            {LOADING_STAGES.map((stage, index) => (
                                <div key={stage} className="flex items-center gap-3 text-xs text-slate-600">
                                    <span className={`h-2 w-2 rounded-full shrink-0 ${index <= loadingStage ? 'bg-stock-green' : 'bg-slate-300'}`} />
                                    <span className={index <= loadingStage ? 'text-slate-900 font-semibold' : 'text-slate-400'}>{stage}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Error State */}
                {!loading && error && !workspace && (
                    <section className="bg-white border border-red-200 rounded-3xl p-8 sm:p-10 shadow-sm max-w-xl mx-auto my-8 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
                            <ShieldAlert className="w-6 h-6" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-900 mb-2">Research Workspace Unavailable</h2>
                        <p className="text-sm text-slate-600 mb-6 leading-relaxed">{error}</p>
                        <button
                            onClick={() => {
                                if (localInference) window.location.reload()
                                else setShowKeyModal(true)
                            }}
                            className="bg-stock-green hover:bg-stock-deep text-white font-semibold px-6 py-2.5 text-xs rounded-full shadow-sm transition-all cursor-pointer"
                        >
                            {localInference ? 'Retry Analysis' : 'Configure Inference'}
                        </button>
                    </section>
                )}

                {exportError && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{exportError}</p>}

                {workspace && (
                    <>
                        <WorkspaceOverview workspace={workspace} />
                        <div className="stock-panel mb-5 flex flex-wrap items-center justify-between gap-2 p-2.5 sm:px-3">
                            <div aria-label="Workspace view" role="group" className="flex flex-wrap items-center gap-1">
                                <button type="button" aria-pressed={view === 'research'} onClick={() => changeView('research')}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold sm:px-3 ${view === 'research' ? 'bg-stock-soft text-stock-green' : 'text-stock-muted hover:bg-stock-canvas'}`}>
                                    <FileText size={16} aria-hidden="true" /> Decision memo
                                </button>
                                <button type="button" aria-pressed={view === 'visuals'} onClick={() => changeView('visuals')}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold sm:px-3 ${view === 'visuals' ? 'bg-stock-soft text-stock-green' : 'text-stock-muted hover:bg-stock-canvas'}`}>
                                    <ChartNoAxesColumn size={16} aria-hidden="true" /> Visuals
                                </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {view === 'research' && <a href="#datapulse" className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-stock-green hover:bg-stock-soft xl:hidden">DataPulse <ArrowUpRight size={14} aria-hidden="true" /></a>}
                                <button type="button" aria-pressed={watched} onClick={toggleWatchlist}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold sm:px-3 ${watched ? 'border-stock-green/25 bg-stock-soft text-stock-green' : 'border-stock-line bg-white text-stock-ink hover:bg-stock-canvas'}`}>
                                    <Bookmark size={15} fill={watched ? 'currentColor' : 'none'} aria-hidden="true" />
                                    {watched ? 'Saved to watchlist' : 'Save to watchlist'}
                                </button>
                            </div>
                            {watchlistNotice && <span role="status" className="basis-full px-2 pb-1 text-xs font-medium text-stock-muted">{watchlistNotice}</span>}
                        </div>
                    </>
                )}

                {workspace && view === 'visuals' && <FinancialVisuals history={workspace.financialHistory ?? []} />}

                {workspace && view === 'research' && (
                    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
                        {/* Left Column: Decision Memo */}
                        <div className="min-w-0 space-y-5">
                            {workspace.coverageStatus.financialData === 'unavailable' && (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                                    Financial statements are unavailable. This memo uses available research sources; the listing market remains unconfirmed.
                                </div>
                            )}
                            <section className="stock-panel p-5 sm:p-7">
                                <h2 className="mb-2 text-xl font-bold tracking-tight text-stock-ink sm:text-2xl">{workspace.memo.title}</h2>
                                <p className="text-sm leading-relaxed text-stock-muted">{workspace.memo.company_snapshot.summary}</p>
                                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                                    {workspace.memo.company_snapshot.highlights.map((item, index) => (
                                        <li key={index} className="flex items-start gap-2 rounded-xl bg-stock-canvas p-3 text-sm leading-snug text-stock-ink">
                                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-stock-green" aria-hidden="true" />{item}
                                        </li>
                                    ))}
                                </ul>
                            </section>

                            <ProfileMatch
                                profile={profile}
                                snapshot={snapshotWorkspace(workspace)}
                                asking={qaLoading || clearingHistory || suggestingQuestions}
                                onAsk={() => {
                                    if (profile) void handleAskQuestion(profileQuestion(profile, ticker))
                                }}
                            />
                            <Section title="Core Investment Thesis" {...workspace.memo.core_thesis} />
                            <Section title="Market Share & Competitive Position" {...workspace.memo.market_and_competitive_position} />
                            <Section title="Financial Quality & Balance Sheet Constraints" {...workspace.memo.financial_quality_and_constraints} />
                            <Section title="Key Risks & Downside Triggers" {...workspace.memo.key_risks_and_stress_points} />
                            <Section title="Recommended Strategic Moves" {...workspace.memo.recommended_next_moves} />

                            {/* Evidence and Disclosures */}
                            <section className="stock-panel p-5 sm:p-7">
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stock-line pb-3">
                                    <h3 className="flex items-center gap-2 text-base font-bold tracking-tight text-stock-ink">
                                        <FileText size={17} className="text-stock-green" aria-hidden="true" />
                                        Evidence and filings
                                    </h3>
                                    <span className="rounded-md bg-stock-soft px-2 py-1 text-xs font-semibold text-stock-green">
                                        {workspace.sourceSummary.filingSourceCount} filing sources
                                    </span>
                                </div>
                                <div className="space-y-3">
                                    {workspace.memo.evidence_and_sources.map((source, index) => (
                                        <div key={index} className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
                                            <div className="text-xs sm:text-sm font-semibold text-slate-900">{source.title}</div>
                                            <div className="text-xs text-slate-500 mt-0.5">{source.relevance}</div>
                                            {source.url && (
                                                <a
                                                    href={source.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs text-stock-green hover:underline inline-flex items-center gap-1 mt-1 font-medium"
                                                >
                                                    <span>Open source</span>
                                                    <ExternalLink className="w-3 h-3" />
                                                </a>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </div>

                        {/* Right Column: DataPulse Agent */}
                        <aside id="datapulse" className="min-w-0 scroll-mt-32 space-y-5">
                            <section className="stock-panel overflow-hidden">
                                <div className="flex items-center gap-3 bg-stock-deep px-5 py-4 text-white sm:px-6">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-stock-lime">
                                        <Sparkles size={19} aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h2 className="text-lg font-bold tracking-tight">DataPulse</h2>
                                        <p className="text-xs text-[#d6e5d8]">Ask follow-up questions using the memo and its sources.</p>
                                    </div>
                                </div>
                                <div className="p-4 sm:p-5">
                                    {/* Suggested Questions */}
                                    <div className="mb-4 rounded-xl bg-stock-canvas p-3.5">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                                                <HelpCircle className="w-3.5 h-3.5 text-stock-green" />
                                                <span>Suggested questions</span>
                                            </div>
                                            <button
                                                onClick={handleRefreshSuggestions}
                                                disabled={suggestingQuestions || qaLoading || clearingHistory}
                                                className="text-xs text-slate-500 hover:text-stock-green inline-flex items-center gap-1 transition-colors disabled:opacity-50 cursor-pointer font-medium"
                                                title="Regenerate question ideas"
                                            >
                                                <RefreshCw className={`w-3 h-3 ${suggestingQuestions ? 'animate-spin text-stock-green' : ''}`} />
                                                <span>Refresh</span>
                                            </button>
                                        </div>

                                        <div className="space-y-2">
                                            {(workspace.suggestedQuestions || []).map((q, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => void handleAskQuestion(q)}
                                                    disabled={qaLoading || clearingHistory || suggestingQuestions}
                                                    className="flex w-full items-start gap-2 rounded-lg border border-stock-line bg-white p-2.5 text-left text-xs leading-snug text-stock-ink transition-colors hover:border-stock-green/40 hover:bg-stock-soft disabled:opacity-60"
                                                >
                                                    <span className="flex-1 font-medium">{q}</span>
                                                    <ArrowUpRight size={13} className="mt-0.5 shrink-0 text-stock-green" aria-hidden="true" />
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Question Input Box */}
                                    <div className="space-y-3">
                                        <div className="relative">
                                            <textarea
                                                value={questionInput}
                                                onChange={(e) => setQuestionInput(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && !e.shiftKey) {
                                                        e.preventDefault()
                                                        void handleAskQuestion()
                                                    }
                                                }}
                                                rows={3}
                                                aria-label={`Question about ${ticker}`}
                                                disabled={qaLoading || clearingHistory || suggestingQuestions}
                                                className="w-full border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:bg-white focus:border-stock-green focus:ring-2 focus:ring-stock-green/10 transition-all placeholder:text-slate-400 rounded-xl resize-none"
                                                placeholder={`Ask about ${ticker}’s valuation, earnings, or risks`}
                                            />
                                        </div>

                                        <div className="flex items-center justify-between gap-3">
                                            <div className="text-xs text-stock-muted">
                                                Press <kbd className="rounded border border-stock-line bg-white px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> to ask
                                            </div>
                                            <button
                                                onClick={() => void handleAskQuestion()}
                                                disabled={qaLoading || clearingHistory || suggestingQuestions || !questionInput.trim()}
                                                className="bg-stock-green hover:bg-stock-deep text-white font-semibold px-5 h-9 text-xs rounded-full shadow-sm hover:shadow disabled:opacity-40 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                                            >
                                                {qaLoading ? (
                                                    <>
                                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                                        <span>Analyzing...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Send className="w-3.5 h-3.5" />
                                                        <span>Ask DataPulse</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {qaError && (
                                        <div role="alert" className="mt-3 bg-red-50 border border-red-200 p-3 text-xs leading-relaxed text-red-700 rounded-xl">
                                            {qaError}
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* DataPulse Conversation History Stream */}
                            <section className="space-y-4">
                                <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                        <MessageSquare className="w-4 h-4 text-stock-green" />
                                        <span>Conversation ({(workspace.qaHistory || []).length})</span>
                                    </div>
                                    {(workspace.qaHistory || []).length > 0 && (
                                        <button
                                            onClick={clearHistory}
                                            disabled={clearingHistory || qaLoading || exporting || suggestingQuestions}
                                            className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1 transition-colors cursor-pointer"
                                        >
                                            <Trash2 className="w-3 h-3" />
                                            <span>{clearingHistory ? 'Clearing...' : 'Clear'}</span>
                                        </button>
                                    )}
                                </div>

                                {(workspace.qaHistory || []).length === 0 ? (
                                    <p className="stock-panel p-4 text-sm text-stock-muted">Your questions and answers will appear here.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {workspace.qaHistory.map((item) => (
                                            <QAInteractionCard
                                                key={item.id}
                                                interaction={item}
                                                onAskFollowup={(q) => void handleAskQuestion(q)}
                                            />
                                        ))}
                                        <div ref={qaBottomRef} />
                                    </div>
                                )}
                            </section>
                        </aside>
                    </div>
                )}
            </main>

            <ApiKeyModal
                isOpen={showKeyModal && !localInference}
                onClose={() => setShowKeyModal(false)}
                onSave={refreshKeyStatus}
            />
        </div>
    )
}
