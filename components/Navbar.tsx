"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { signout } from '@/app/login/actions'

export default function Navbar({ user }: { user: any }) {
    const pathname = usePathname()
    const [isMenuOpen, setIsMenuOpen] = useState(false)

    // Close menu when clicking a link
    const handleLinkClick = () => {
        setIsMenuOpen(false)
    }

    // Toggle menu
    const toggleMenu = () => {
        setIsMenuOpen(!isMenuOpen)
    }

    if (!user) return null // Don't show navbar if not logged in (or maybe show public links?)

    return (
        <nav style={{
            background: 'var(--card-bg)',
            borderBottom: '1px solid rgba(0,0,0,0.1)',
            padding: '1rem 2rem',
            position: 'sticky',
            top: 0,
            zIndex: 100
        }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                maxWidth: '1200px',
                margin: '0 auto'
            }}>
                <Link href="/" style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    textDecoration: 'none',
                    color: 'var(--foreground)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                }}>
                    BirdApp 🦜
                </Link>

                {/* Desktop Menu */}
                <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }} className="desktop-menu">
                    <Link
                        href="/"
                        style={{
                            textDecoration: 'none',
                            color: pathname === '/' ? 'var(--primary)' : 'var(--foreground)',
                            fontWeight: pathname === '/' ? 'bold' : 'normal'
                        }}
                    >
                        Enregistrer
                    </Link>
                    <Link
                        href="/dashboard"
                        style={{
                            textDecoration: 'none',
                            color: pathname.startsWith('/dashboard') ? 'var(--primary)' : 'var(--foreground)',
                            fontWeight: pathname.startsWith('/dashboard') ? 'bold' : 'normal'
                        }}
                    >
                        Mes Découvertes
                    </Link>

                    <div style={{ width: '1px', height: '20px', background: '#ccc' }}></div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>
                            {user.user_metadata?.first_name || 'Explorateur'}
                        </span>
                        <form action={signout}>
                            <button style={{
                                background: 'transparent',
                                border: '1px solid #ef4444',
                                color: '#ef4444',
                                padding: '0.4rem 0.8rem',
                                borderRadius: '0.5rem',
                                cursor: 'pointer',
                                fontSize: '0.85rem'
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
                        padding: '0.5rem'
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
                    gap: '1rem',
                    borderTop: '1px solid rgba(0,0,0,0.05)',
                    marginTop: '1rem'
                }} className="mobile-menu">
                    <Link
                        href="/"
                        onClick={handleLinkClick}
                        style={{
                            textDecoration: 'none',
                            color: pathname === '/' ? 'var(--primary)' : 'var(--foreground)',
                            fontWeight: pathname === '/' ? 'bold' : 'normal',
                            padding: '0.5rem 0'
                        }}
                    >
                        Enregistrer
                    </Link>
                    <Link
                        href="/dashboard"
                        onClick={handleLinkClick}
                        style={{
                            textDecoration: 'none',
                            color: pathname.startsWith('/dashboard') ? 'var(--primary)' : 'var(--foreground)',
                            fontWeight: pathname.startsWith('/dashboard') ? 'bold' : 'normal',
                            padding: '0.5rem 0'
                        }}
                    >
                        Mes Découvertes
                    </Link>

                    <div style={{ height: '1px', background: 'rgba(0,0,0,0.1)', margin: '0.5rem 0' }}></div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>
                            {user.user_metadata?.first_name || 'Explorateur'}
                        </span>
                        <form action={signout}>
                            <button style={{
                                background: '#fee2e2',
                                border: 'none',
                                color: '#ef4444',
                                padding: '0.4rem 0.8rem',
                                borderRadius: '0.5rem',
                                cursor: 'pointer',
                                fontSize: '0.85rem',
                                fontWeight: 'bold'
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
