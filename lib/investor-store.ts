import { HORIZONS, MARKETS, OBJECTIVES, RISK_LEVELS, type InvestorProfile, type ResearchSnapshot } from '@/lib/investor'

const PROFILE_KEY = 'stockx_investor_profile'
const WATCHLIST_KEY = 'stockx_research_watchlist'

function readLocal(key: string): unknown {
    try {
        const record = localStorage.getItem(key)
        return record ? JSON.parse(record) : null
    } catch {
        return null
    }
}

function writeLocal(key: string, value: unknown): boolean {
    try {
        localStorage.setItem(key, JSON.stringify(value))
        return true
    } catch {
        return false
    }
}

export function readInvestorProfile(): InvestorProfile | null {
    const value = readLocal(PROFILE_KEY)
    if (!value || typeof value !== 'object') return null
    const profile = value as InvestorProfile
    if (typeof profile.name !== 'string' || !Object.hasOwn(OBJECTIVES, profile.objective)
        || !Object.hasOwn(RISK_LEVELS, profile.risk) || !Object.hasOwn(HORIZONS, profile.horizon)
        || !Object.hasOwn(MARKETS, profile.market)) return null
    return profile
}

export function saveInvestorProfile(profile: InvestorProfile) {
    return writeLocal(PROFILE_KEY, { ...profile, name: profile.name.trim() })
}

export function readWatchlist(): ResearchSnapshot[] {
    const value = readLocal(WATCHLIST_KEY)
    if (!Array.isArray(value)) return []
    return value.filter((item): item is ResearchSnapshot => item && typeof item.ticker === 'string'
        && typeof item.capturedAt === 'string' && Array.isArray(item.financialHistory))
}

export function upsertWatchlistItem(snapshot: ResearchSnapshot) {
    return writeLocal(WATCHLIST_KEY, [snapshot, ...readWatchlist().filter((item) => item.ticker !== snapshot.ticker)])
}

export function removeWatchlistItem(ticker: string) {
    return writeLocal(WATCHLIST_KEY, readWatchlist().filter((item) => item.ticker !== ticker))
}
