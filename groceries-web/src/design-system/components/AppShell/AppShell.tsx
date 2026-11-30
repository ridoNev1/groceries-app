import { LogOut, Menu as MenuIcon, Monitor, Moon, Sun } from 'lucide-react'
import { useState, type ReactElement, type ReactNode } from 'react'
import { initials } from '../../lib/format'
import { useTheme, type ThemeMode } from '../../lib/theme'
import { Avatar } from '../AvatarStack/AvatarStack'
import { IconButton } from '../Button/Button'
import { Drawer } from '../Drawer/Drawer'
import { Menu } from '../Menu/Menu'
import { SegmentedControl } from '../SegmentedControl/SegmentedControl'
import './AppShell.css'

export interface NavItem {
  label: string
  href: string
  /** Ikon garis 18px (mis. lucide-react, strokeWidth 1.8) */
  icon: ReactElement
  /** Hitungan tertunda, tampil sebagai pil peach */
  count?: number
  current?: boolean
  /** Judul grup sebelum item ini */
  group?: string
}

export interface OrgInfo {
  name: string
  /** Baris kecil di bawah nama, mis. "Operasional" */
  sub?: string
  /** Ikon/logo di kotak bergradien; default inisial nama */
  mark?: ReactNode
}

export interface AppShellProps {
  org: OrgInfo
  nav: NavItem[]
  /** Di bawah kartu organisasi, mis. pemilih hub */
  sideTop?: ReactNode
  /** Satu Card variant="highlight" di bawah menu: kebijakan atau pengumuman */
  highlight?: ReactNode
  user?: { name: string; role: string }
  /** Tampilkan tombol keluar di baris user */
  onLogout?: () => void
  /** Render tautan (mis. Link dari router). Default <a href>. */
  renderLink?: (item: NavItem, props: { className: string; 'aria-current'?: 'page'; onClick?: () => void; children: ReactNode }) => ReactElement
  children: ReactNode
}

function OrgCard({ org }: { org: OrgInfo }) {
  return (
    <div className="ca-org">
      <span className="ca-org__mark" aria-hidden="true">
        {org.mark ?? initials(org.name)}
      </span>
      <div className="ca-org__text">
        <p className="ca-org__name">{org.name}</p>
        {org.sub ? <p className="ca-org__sub">{org.sub}</p> : null}
      </div>
    </div>
  )
}

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
]

/** Pilihan tema Sistem/Terang/Gelap. `compact`: tombol ikon dengan menu (untuk baris user di sidebar). */
export function ThemeToggle({ compact }: { compact?: boolean }) {
  const mode = useTheme((s) => s.mode)
  const setMode = useTheme((s) => s.setMode)
  if (compact) {
    const Current = mode === 'dark' ? Moon : mode === 'light' ? Sun : Monitor
    return (
      <Menu
        label={`Tema tampilan: ${THEME_OPTIONS.find((o) => o.value === mode)?.label}`}
        trigger={
          <button type="button" className="ca-iconbtn" aria-label={`Tema tampilan: ${THEME_OPTIONS.find((o) => o.value === mode)?.label}`}>
            <Current size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        }
        items={THEME_OPTIONS.map((o) => ({ label: o.value === mode ? `${o.label} (aktif)` : o.label, onClick: () => setMode(o.value) }))}
      />
    )
  }
  return (
    <div className="ca-theme">
      <span className="ca-theme__label" aria-hidden="true">
        Tema
      </span>
      <SegmentedControl size="sm" label="Tema tampilan" value={mode} onChange={(v) => setMode(v as ThemeMode)} options={THEME_OPTIONS} />
    </div>
  )
}

/** Sidebar 240px + area konten. Di bawah 768px sidebar menjadi menu (drawer kiri). */
export function AppShell({ org, nav, sideTop, highlight, user, onLogout, renderLink, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const sidebar = (inDrawer: boolean) => (
    <div className="ca-side">
      {inDrawer ? null : <OrgCard org={org} />}
      {sideTop}
      <nav className="ca-nav" aria-label="Menu utama">
        {nav.map((it) => {
          const content = (
            <>
              {it.icon}
              <span>{it.label}</span>
              {it.count ? (
                <span className="ca-nav__count" aria-label={`${it.count} menunggu`}>
                  {it.count}
                </span>
              ) : null}
            </>
          )
          const props = {
            className: 'ca-nav__item',
            'aria-current': it.current ? ('page' as const) : undefined,
            onClick: inDrawer ? () => setMenuOpen(false) : undefined,
            children: content,
          }
          return (
            <div key={it.href} style={{ display: 'contents' }}>
              {it.group ? <p className="ca-nav__group">{it.group}</p> : null}
              {renderLink ? renderLink(it, props) : <a href={it.href} {...props} />}
            </div>
          )
        })}
      </nav>
      <div className="ca-side__foot">
        {highlight}
        {user ? (
          <div className="ca-user">
            <Avatar name={user.name} />
            <div className="ca-user__text">
              <p className="ca-user__name">{user.name}</p>
              <p className="ca-user__role">{user.role}</p>
            </div>
            <ThemeToggle compact />
            {onLogout ? (
              <IconButton icon={<LogOut size={16} strokeWidth={1.8} aria-hidden="true" />} aria-label="Keluar" onClick={onLogout} />
            ) : null}
          </div>
        ) : (
          <ThemeToggle />
        )}
      </div>
    </div>
  )

  return (
    <div className="ca-shell">
      <aside className="ca-shell__side">{sidebar(false)}</aside>
      <header className="ca-shell__top">
        <IconButton icon={<MenuIcon size={18} strokeWidth={1.8} />} aria-label="Buka menu" onClick={() => setMenuOpen(true)} />
        <OrgCard org={org} />
      </header>
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} side="left" title={org.name} className="ca-shell__drawer">
        {sidebar(true)}
      </Drawer>
      <main className="ca-shell__main" id="konten">
        {children}
      </main>
    </div>
  )
}
