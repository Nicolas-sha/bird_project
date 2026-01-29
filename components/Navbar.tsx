"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { signout } from '@/app/login/actions'

export default function Navbar({ user }: { user: any }) {
    const pathname = usePathname()
    const [isMenuOpen, setIsMenuOpen] = useState(false)

    const handleLinkClick = () => {
        setIsMenuOpen(false)
    }

    const toggleMenu = () => {
        setIsMenuOpen(!isMenuOpen)
    }

    if (!user) return null

    return (
        <nav style={{
            background: 'var(--card-bg)',
            borderBottom: '1px solid rgba(22, 163, 74, 0.1)',
            padding: '0.875rem 2rem',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            backdropFilter: 'blur(8px)',
            boxShadow: 'var(--shadow-sm)'
        }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                maxWidth: '1200px',
                margin: '0 auto'
            }}>
                <Link href="/" style={{
                    fontSize: '1.4rem',
                    fontWeight: '800',
                    textDecoration: 'none',
                    background: 'linear-gradient(135deg, #16A34A 0%, #22c55e 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    letterSpacing: '-0.02em'
                }}>
                    🐦 BirdApp
                </Link>

                {/* Desktop Menu */}
                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }} className="desktop-menu">
                    <Link
                        href="/"
                        style={{
                            textDecoration: 'none',
                            color: pathname === '/' ? 'var(--primary)' : 'var(--foreground-muted)',
                            fontWeight: pathname === '/' ? '600' : '500',
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: pathname === '/' ? 'rgba(22, 163, 74, 0.1)' : 'transparent',
                            transition: 'all 150ms ease'
                        }}
                    >
                        🎙️ Enregistrer
                    </Link>
                    <Link
                        href="/dashboard"
                        style={{
                            textDecoration: 'none',
                            color: pathname.startsWith('/dashboard') ? 'var(--primary)' : 'var(--foreground-muted)',
                            fontWeight: pathname.startsWith('/dashboard') ? '600' : '500',
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: pathname.startsWith('/dashboard') ? 'rgba(22, 163, 74, 0.1)' : 'transparent',
                            transition: 'all 150ms ease'
                        }}
                    >
                        🦜 Mes Découvertes
                    </Link>

                    <div style={{
                        width: '1px',
                        height: '24px',
                        background: 'var(--secondary-light)',
                        margin: '0 0.5rem'
                    }}></div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{
                            fontSize: '0.9rem',
                            color: 'var(--foreground-muted)',
                            fontWeight: '500'
                        }}>
                            👋 {user.user_metadata?.first_name || 'Explorateur'}
                        </span>
                        <form action={signout}>
                            <button style={{
                                background: 'transparent',
                                border: '2px solid var(--secondary)',
                                color: 'var(--foreground-muted)',
                                padding: '0.5rem 1rem',
                                borderRadius: 'var(--radius-md)',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                fontWeight: '600',
                                transition: 'all 150ms ease'
                            }}>
                                Déconnexion
                            </button>
                        </form>
                    </div>
                </div>

                {/* Mobile Menu Button */}
                <button
                    className="mobile-menu-btn"
                    onClick={toggleMenu}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0.5rem',
                        color: 'var(--foreground)'
                    }}
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        {isMenuOpen ? (
                            <path d="M18 6L6 18M6 6l12 12" />
                        ) : (
                            <path d="M3 12h18M3 6h18M3 18h18" />
                        )}
                    </svg>
                </button>
            </div>

            {/* Mobile Dropdown */}
            {isMenuOpen && (
                <div style={{
                    paddingTop: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    borderTop: '1px solid rgba(22, 163, 74, 0.1)',
                    marginTop: '1rem'
                }} className="mobile-menu">
                    <Link
                        href="/"
                        onClick={handleLinkClick}
                        style={{
                            textDecoration: 'none',
                            color: pathname === '/' ? 'var(--primary)' : 'var(--foreground)',
                            fontWeight: pathname === '/' ? '600' : '500',
                            padding: '0.75rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: pathname === '/' ? 'rgba(22, 163, 74, 0.1)' : 'transparent'
                        }}
                    >
                        🎙️ Enregistrer
                    </Link>
                    <Link
                        href="/dashboard"
                        onClick={handleLinkClick}
                        style={{
                            textDecoration: 'none',
                            color: pathname.startsWith('/dashboard') ? 'var(--primary)' : 'var(--foreground)',
                            fontWeight: pathname.startsWith('/dashboard') ? '600' : '500',
                            padding: '0.75rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: pathname.startsWith('/dashboard') ? 'rgba(22, 163, 74, 0.1)' : 'transparent'
                        }}
                    >
                        🦜 Mes Découvertes
                    </Link>

                    <div style={{ height: '1px', background: 'rgba(22, 163, 74, 0.1)', margin: '0.5rem 0' }}></div>

                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.5rem 1rem'
                    }}>
                        <span style={{ fontSize: '0.9rem', color: 'var(--foreground-muted)' }}>
                            👋 {user.user_metadata?.first_name || 'Explorateur'}
                        </span>
                        <form action={signout}>
                            <button style={{
                                background: 'rgba(220, 38, 38, 0.1)',
                                border: 'none',
                                color: '#dc2626',
                                padding: '0.5rem 1rem',
                                borderRadius: 'var(--radius-md)',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                fontWeight: '600'
                            }}>
                                Déconnexion
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
                .desktop-menu { display: flex; }
                .mobile-menu-btn { display: none; }
                .mobile-menu { display: none; }

                @media (max-width: 768px) {
                    .desktop-menu { display: none !important; }
                    .mobile-menu-btn { display: block !important; }
                    .mobile-menu { display: flex !important; }
                }
            `}</style>
        </nav>
    )
}
