import { Building2, Handshake, LayoutDashboard, SquareKanban, Users } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { Notice } from './Notice'

const SECTIONS = [
  { name: 'Dashboard', to: '/', icon: LayoutDashboard },
  { name: 'Organizations', to: '/organizations', icon: Building2 },
  { name: 'Contacts', to: '/contacts', icon: Users },
  { name: 'Deals', to: '/deals', icon: Handshake },
  { name: 'Pipeline', to: '/pipeline', icon: SquareKanban },
]

/**
 * The navigation down the left side, with the current page beside it. Each address starts its page afresh, so a form
 * left open on one record can't be saved to another.
 */
export function Shell() {
  const { pathname } = useLocation()
  return (
    <div className="grid grid-cols-[122px_minmax(0,1fr)] pr-6 pb-10">
      <header className="pt-[30px]">
        <div className="sticky top-6">
          <Link to="/" className="mb-[22px] block text-center text-[15px] font-bold tracking-[-0.03em]">
            Accountable
          </Link>
          <nav aria-label="Main" className="grid gap-1.5">
            {SECTIONS.map(({ name, to, icon: Icon }) => (
              <NavLink
                key={name}
                to={to}
                end={to === '/'}
                className="group grid justify-items-center gap-[5px] py-2.5 text-xs font-medium text-muted aria-[current]:font-semibold aria-[current]:text-ink"
              >
                <span className="rounded-xl px-[15px] py-[9px] group-hover:bg-white group-aria-[current]:bg-green">
                  <Icon size={20} strokeWidth={1.75} aria-hidden />
                </span>
                {name}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="min-w-0 pt-[26px]">
        <Outlet key={pathname} />
      </main>
      <Notice />
    </div>
  )
}
