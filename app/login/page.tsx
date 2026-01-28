"use client"

import { login, signup } from './actions'
import styles from './login.module.css'
import { useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

function LoginForm() {
    const [mode, setMode] = useState<'login' | 'signup'>('login')
    const searchParams = useSearchParams()
    const error = searchParams.get('error')
    const message = searchParams.get('message')

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.header}>
                    <h1 className={styles.title}>
                        {mode === 'login' ? 'Bon retour ! 🐦' : 'Rejoignez-nous 🥚'}
                    </h1>
                    <div className={styles.tabs}>
                        <button
                            className={`${styles.tab} ${mode === 'login' ? styles.activeTab : ''}`}
                            onClick={() => setMode('login')}
                            type="button"
                        >
                            Connexion
                        </button>
                        <button
                            className={`${styles.tab} ${mode === 'signup' ? styles.activeTab : ''}`}
                            onClick={() => setMode('signup')}
                            type="button"
                        >
                            Inscription
                        </button>
                    </div>
                </div>

                <form className={styles.formContent}>

                    {error && (
                        <div className={styles.errorAlert}>
                            {error}
                        </div>
                    )}

                    {message && (
                        <div className={styles.successAlert}>
                            {message}
                        </div>
                    )}

                    <div className={styles.field}>
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            placeholder="nom@exemple.com"
                            defaultValue="nicoshahata@gmail.com"
                        />
                    </div>

                    <div className={styles.field}>
                        <label htmlFor="password">Mot de passe</label>
                        <input
                            id="password"
                            name="password"
                            type="password"
                            required
                            placeholder="••••••••"
                            defaultValue="000000"
                        />
                    </div>

                    {mode === 'signup' && (
                        <div className={`${styles.field} ${styles.animateFadeIn}`}>
                            <label htmlFor="first_name">Prénom</label>
                            <input id="first_name" name="first_name" type="text" required placeholder="Votre prénom" />
                        </div>
                    )}

                    <div className={styles.actions}>
                        {mode === 'login' ? (
                            <button formAction={login} className={styles.primaryBtn}>
                                Se connecter
                            </button>
                        ) : (
                            <button formAction={signup} className={styles.primaryBtn}>
                                Créer mon compte
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    )
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div>Chargement...</div>}>
            <LoginForm />
        </Suspense>
    )
}
