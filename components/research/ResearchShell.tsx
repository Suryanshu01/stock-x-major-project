import type { ReactNode } from 'react'
import { StockNavigation } from '@/components/layout/StockNavigation'

export function ResearchShell({ active, children }: { active: 'profile' | 'watchlist'; children: ReactNode }) {
    return (
        <div className="min-h-screen bg-stock-canvas text-stock-ink">
            <StockNavigation active={active} />
            <main className="stock-container pb-16 pt-7 sm:pt-10">{children}</main>
        </div>
    )
}
