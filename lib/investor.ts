import { financialYearLabel, formatMultiple, formatPercent, hasNumber } from '@/lib/financial-metrics'
import type { FinancialYear, WorkspaceSession } from '@/lib/workspace'

export const OBJECTIVES = {
    growth: 'Growth',
    income: 'Dividend income',
    preservation: 'Capital preservation',
} as const

export const RISK_LEVELS = {
    conservative: 'Conservative',
    balanced: 'Balanced',
    aggressive: 'Aggressive',
} as const

export const HORIZONS = {
    short: 'Under 3 years',
    medium: '3–5 years',
    long: 'Over 5 years',
} as const

export const MARKETS = {
    both: 'US and India',
    us: 'United States',
    india: 'India',
} as const

export interface InvestorProfile {
    name: string
    objective: keyof typeof OBJECTIVES
    risk: keyof typeof RISK_LEVELS
    horizon: keyof typeof HORIZONS
    market: keyof typeof MARKETS
}

export const DEFAULT_PROFILE: InvestorProfile = {
    name: '',
    objective: 'growth',
    risk: 'balanced',
    horizon: 'long',
    market: 'both',
}

export interface ResearchSnapshot {
    ticker: string
    company: string
    sector: string
    market: string
    capturedAt: string
    workspaceId: string
    financialHistory: FinancialYear[]
}

export function snapshotWorkspace(workspace: WorkspaceSession): ResearchSnapshot {
    return {
        ticker: workspace.ticker,
        company: workspace.memo.company_snapshot.company || workspace.ticker,
        sector: workspace.memo.company_snapshot.sector,
        market: workspace.coverageStatus.market,
        capturedAt: new Date().toISOString(),
        workspaceId: workspace.workspaceId,
        financialHistory: workspace.financialHistory ?? [],
    }
}

export interface MatchFactor {
    label: string
    status: 'aligned' | 'review' | 'missing'
    detail: string
}

const RISK_RULES = {
    conservative: { leverage: 1, marginRange: 5 },
    balanced: { leverage: 2, marginRange: 10 },
    aggressive: { leverage: 3, marginRange: 20 },
}

const HORIZON_RULES = {
    short: { leverage: 1, marginRange: 5 },
    medium: { leverage: 2, marginRange: 10 },
    long: { leverage: 3, marginRange: 20 },
}

const GOAL_PRIORITIES = {
    growth: 'Look for rising revenue per share alongside a positive operating margin.',
    income: 'Check the reported dividend yield and whether free cash flow supports distributions.',
    preservation: 'Check whether current assets cover short-term obligations and the business generates free cash flow.',
}

function profileLimits(profile: InvestorProfile) {
    return {
        leverage: Math.min(RISK_RULES[profile.risk].leverage, HORIZON_RULES[profile.horizon].leverage),
        marginRange: Math.min(RISK_RULES[profile.risk].marginRange, HORIZON_RULES[profile.horizon].marginRange),
    }
}

function factor(label: string, aligned: boolean | null, detail: string): MatchFactor {
    return { label, status: aligned === null ? 'missing' : aligned ? 'aligned' : 'review', detail }
}

function goalFactor(objective: InvestorProfile['objective'], latest?: FinancialYear, prior?: FinancialYear): MatchFactor {
    const year = financialYearLabel(latest)
    const cashFlow = latest?.freeCashFlow ?? latest?.freeCashFlowPerShare
    if (objective === 'income') {
        const yieldRatio = latest?.dividendYield
        if (!hasNumber(yieldRatio) || !hasNumber(cashFlow)) {
            return factor('Dividend support', null, 'Annual dividend yield and free cash flow are needed.')
        }
        return factor('Dividend support', yieldRatio > 0 && cashFlow > 0,
            `${year} dividend yield was ${formatPercent(yieldRatio)}. Free cash flow was ${cashFlow > 0 ? 'positive' : 'zero or negative'}.`)
    }

    if (objective === 'preservation') {
        const ratio = latest?.currentRatio
        if (!hasNumber(ratio) || !hasNumber(cashFlow)) {
            return factor('Liquidity and cash flow', null, 'An annual current ratio and free cash flow are needed.')
        }
        return factor('Liquidity and cash flow', ratio >= 1 && cashFlow > 0,
            `${year} current ratio was ${formatMultiple(ratio)}. Free cash flow was ${cashFlow > 0 ? 'positive' : 'zero or negative'}. Your goal checks for at least 1× and positive cash flow.`)
    }

    const sales = latest?.revenuePerShare
    const priorSales = prior?.revenuePerShare
    const margin = latest?.operatingProfitMargin
    if (!hasNumber(sales) || !hasNumber(priorSales) || priorSales <= 0 || !hasNumber(margin)
        || latest?.currency !== prior?.currency) {
        return factor('Growth evidence', null, 'Comparable revenue per share for two consecutive years and the latest operating margin are needed.')
    }
    const growth = (sales - priorSales) / priorSales
    return factor('Growth evidence', growth > 0 && margin > 0,
        `${year} revenue per share changed ${formatPercent(growth)} from the prior year. Operating margin was ${formatPercent(margin)}.`)
}

export function evaluateProfileMatch(profile: InvestorProfile, research: ResearchSnapshot) {
    const [latest] = research.financialHistory
    const prior = latest && research.financialHistory.find((year) => year.year === latest.year - 1)
    const limits = profileLimits(profile)
    const goal = goalFactor(profile.objective, latest, prior)

    const leverage = latest?.debtToEquityRatio
    const debt = factor('Balance sheet leverage', hasNumber(leverage) ? leverage >= 0 && leverage <= limits.leverage : null,
        hasNumber(leverage)
            ? `${financialYearLabel(latest)} debt to equity was ${formatMultiple(leverage)}. Your profile checks for 0–${formatMultiple(limits.leverage)}.`
            : 'An annual debt-to-equity ratio is needed.')

    const margins = research.financialHistory.slice(0, 3).map((year) => year.operatingProfitMargin).filter(hasNumber)
    const range = margins.length === 3 ? (Math.max(...margins) - Math.min(...margins)) * 100 : null
    const stability = factor('Operating margin stability', range === null ? null : range <= limits.marginRange,
        range === null
            ? 'Three annual operating margins are needed.'
            : `Operating margin varied by ${range.toFixed(1)} percentage points across the latest three years. Your profile checks for at most ${limits.marginRange} points.`)

    const factors = [goal, debt, stability]
    if (profile.market !== 'both') {
        const market = research.market === 'us' || research.market === 'india' ? research.market : null
        factors.push(factor('Listing market', market ? market === profile.market : null,
            market ? `Listing verified in ${MARKETS[market]}. Your preference is ${MARKETS[profile.market]}.` : 'The listing market is unconfirmed.'))
    }

    const evaluated = factors.filter((check) => check.status !== 'missing').length
    const aligned = factors.filter((check) => check.status === 'aligned').length
    const score = goal.status === 'missing' || debt.status === 'missing' ? null : Math.round(aligned / evaluated * 100)
    const label = score === null ? 'More evidence needed' : score >= 75 ? 'Research priority' : score >= 50 ? 'Mixed alignment' : 'Review before shortlisting'

    return { score, label, factors, evaluated, aligned }
}

export function rankResearch(profile: InvestorProfile, snapshots: ResearchSnapshot[]) {
    return snapshots
        .map((snapshot) => ({ snapshot, match: evaluateProfileMatch(profile, snapshot) }))
        .sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1))
}

export function researchPriorities(profile: InvestorProfile) {
    const limits = profileLimits(profile)
    return [
        GOAL_PRIORITIES[profile.objective],
        `Investigate leverage above ${formatMultiple(limits.leverage)} or three-year operating margin swings above ${limits.marginRange} percentage points.`,
        profile.horizon === 'short'
            ? 'Review liquidity needs and how a short-term drawdown would affect your plan.'
            : 'Check how any single position would affect diversification over your horizon.',
    ]
}

const STARTING_TICKERS = {
    us: {
        growth: ['AAPL', 'MSFT', 'NVDA'],
        income: ['KO', 'PG', 'AAPL'],
        preservation: ['PG', 'KO', 'MSFT'],
    },
    india: {
        growth: ['RELIANCE', 'TITAN', 'INFY'],
        income: ['ITC', 'INFY', 'TCS'],
        preservation: ['HINDUNILVR', 'TCS', 'ITC'],
    },
}

export function researchStarters(profile: InvestorProfile) {
    if (profile.market !== 'both') return STARTING_TICKERS[profile.market][profile.objective]
    return [
        ...STARTING_TICKERS.us[profile.objective].slice(0, 2),
        STARTING_TICKERS.india[profile.objective][0],
    ]
}

export function profileQuestion(profile: InvestorProfile, ticker: string) {
    return `Which evidence and risks matter most when researching ${ticker} for ${OBJECTIVES[profile.objective].toLowerCase()}, with ${RISK_LEVELS[profile.risk].toLowerCase()} risk tolerance and an investment horizon of ${HORIZONS[profile.horizon].toLowerCase()}?`
}
