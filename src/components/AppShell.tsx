import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/auth-context'
import { cn } from '@/lib/format'
import { Button } from '@/components/ui'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-[3px] px-2.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] transition-colors',
    isActive ? 'bg-accent text-ink' : 'text-paper/80 hover:bg-paper/10 hover:text-paper',
  )

export function AppShell() {
  const { user, profile, isModerator, isAdmin, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    const segment = pathname.split('/')[1] ?? ''
    const titles: Record<string, string> = {
      '': 'Manifest barang kampus',
      browse: 'Jelajahi barang',
      posts: 'Catatan barang',
      dashboard: 'Meja kerja',
      moderation: 'Moderasi report',
      admin: 'Pos Lost & Found',
      login: 'Masuk',
      register: 'Daftar akun',
      'forgot-password': 'Reset password',
      'reset-password': 'Password baru',
      privasi: 'Kebijakan privasi',
      aturan: 'Aturan komunitas',
    }
    document.title = `${titles[segment] ?? 'Halaman'} | TemuKembali`
  }, [pathname])

  async function handleSignOut() {
    setOpen(false)
    await signOut()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:border focus:border-ink focus:bg-accent focus:px-3 focus:py-2 focus:text-ink"
      >
        Lompat ke konten
      </a>

      <header className="sticky top-0 z-40 border-b-2 border-ink bg-ink">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
            <img src="/icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
            <span className="flex flex-col leading-none">
              <span className="text-[17px] font-extrabold tracking-tight text-paper">TemuKembali</span>
              <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/50">
                Lost &amp; Found Kampus
              </span>
            </span>
          </Link>

<div className="hidden flex-1 items-center justify-end gap-5 md:flex">
            <nav aria-label="Navigasi utama" className="flex items-center gap-1">
              <NavLink to="/browse" className={navLinkClass}>
                Jelajahi
              </NavLink>
              {user && (
                <NavLink to="/posts/new" className={navLinkClass}>
                  Buat Post
                </NavLink>
              )}
              {user && (
                <NavLink to="/dashboard" end className={navLinkClass}>
                  Dashboard
                </NavLink>
              )}
              {user && (
                <NavLink to="/dashboard/responses" end className={navLinkClass}>
                  Response
                </NavLink>
              )}
              {isModerator && (
                <NavLink to="/moderation" className={navLinkClass}>
                  Moderasi
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Pos L&amp;F
                </NavLink>
              )}
            </nav>

            <div className="flex items-center gap-3 border-l border-paper/20 pl-5">
              {user ? (
                <>
                  <span className="max-w-36 truncate font-mono text-[11px] uppercase tracking-[0.06em] text-paper/60">
                    {profile?.display_name ?? user.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="rounded-[3px] border border-paper/40 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-paper transition-colors hover:border-accent hover:text-accent"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-[3px] px-2.5 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-paper/80 hover:text-paper"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-[3px] border-2 border-accent bg-accent px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            className="rounded-[3px] border border-paper/40 p-2.5 text-paper md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">{open ? 'Tutup menu' : 'Buka menu'}</span>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              {open ? (
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>

        {open && (
          <nav
            id="mobile-nav"
            aria-label="Navigasi mobile"
            className="border-t border-paper/20 bg-ink md:hidden"
          >
            <div className="container-page flex flex-col gap-1 py-3">
              <NavLink to="/browse" className={navLinkClass} onClick={() => setOpen(false)}>
                Jelajahi
              </NavLink>
              {user && (
                <NavLink to="/posts/new" className={navLinkClass} onClick={() => setOpen(false)}>
                  Buat Post
                </NavLink>
              )}
{user && (
                <NavLink
                  to="/dashboard"
                  end
                  className={navLinkClass}
                  onClick={() => setOpen(false)}
                >
                  Dashboard
                </NavLink>
              )}
              {user && (
                <NavLink
                  to="/dashboard/responses"
                  end
                  className={navLinkClass}
                  onClick={() => setOpen(false)}
                >
                  Response Saya
                </NavLink>
              )}
{isModerator && (
                <NavLink to="/moderation" className={navLinkClass} onClick={() => setOpen(false)}>
                  Moderasi
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass} onClick={() => setOpen(false)}>
                  Pos L&amp;F
                </NavLink>
              )}
              <div className="mt-2 border-t border-paper/20 pt-3">
                {user ? (
                  <Button variant="secondary" size="sm" onClick={handleSignOut} className="w-full">
                    Keluar ({profile?.display_name ?? 'akun'})
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      to="/login"
                      onClick={() => setOpen(false)}
                      className="flex-1 rounded-[3px] border border-paper/40 px-3 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-paper"
                    >
                      Masuk
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setOpen(false)}
                      className="flex-1 rounded-[3px] border-2 border-accent bg-accent px-3 py-2.5 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink"
                    >
                      Daftar
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="flex-1 py-8 sm:py-10">
        <div className="container-page">
          <Outlet />
        </div>
      </main>

      <footer className="border-t-2 border-ink bg-paper-deep">
        <div className="container-page flex flex-col gap-4 py-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-md">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/60">
              TemuKembali / Manifest
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              Bukti kepemilikan dan catatan serah-terima tidak dipublikasikan. Barang yang sudah selesai
              keluar dari daftar terbuka.
            </p>
          </div>
          <div className="flex flex-col gap-2 font-mono text-[11px] uppercase tracking-[0.08em] sm:text-right">
            <Link to="/privasi" className="text-ink/70 underline decoration-ink/30 hover:text-ink">
              Kebijakan Privasi
            </Link>
            <Link to="/aturan" className="text-ink/70 underline decoration-ink/30 hover:text-ink">
              Aturan Komunitas
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
