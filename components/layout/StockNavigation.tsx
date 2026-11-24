import Link from 'next/link'
import { Activity } from 'lucide-react'
import type { ReactNode } from 'react'

const links = [
    { id: 'research', href: '/', label: 'Research' },
    { id: 'profile', href: '/profile', label: 'Profile' },
    { id: 'watchlist', href: '/watchlist', label: 'Watchlist' },
] as const

export function StockNavigation({ active, children }: {
    active: (typeof links)[number]['id']
    children?: ReactNode
}) {
    return (
        <header className="sticky top-0 z-40 border-b border-stock-line bg-stock-canvas/95 backdrop-blur">
            <div className="stock-container grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-x-6">
                <Link href="/" className="my-2.5 inline-flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-stock-green" aria-label="STOCK X home">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[0.65rem] bg-stock-deep text-stock-lime">
                        <Activity size={20} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="whitespace-nowrap text-lg font-extrabold tracking-[-0.065em] text-stock-ink">STOCK <span className="text-stock-green">X</span></span>
                </Link>
                <nav className="order-last col-span-2 flex min-w-0 items-center gap-1 border-t border-stock-line py-2 sm:order-none sm:col-span-1 sm:border-0 sm:py-0" aria-label="Main navigation">
                    {links.map(({ id, href, label }) => (
                        <Link key={id} href={href} aria-current={active === id ? 'page' : undefined}
                            className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${active === id
                                ? 'bg-stock-soft text-stock-green'
                                : 'text-stock-muted hover:bg-white hover:text-stock-ink'}`}>
                            {label}
                        </Link>
                    ))}
                </nav>
                <div className="flex items-center justify-end gap-2">{children}</div>
            </div>
        </header>
    )
}
