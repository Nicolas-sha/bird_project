import styles from './page.module.css'
import AudioRecorder from '@/components/AudioRecorder'
import { createClient } from '@/utils/supabase/server'
import { signout } from '@/app/login/actions'
import Link from 'next/link'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <main className={styles.main}>
      {/* Global Navbar takes care of the header */}

      <div className={styles.content}>

        <h1 className={styles.title}>
          Bird Recorder 🐦
        </h1>
        <p className={styles.description}>
          Commencez à enregistrer les chants d'oiseaux autour de vous.
        </p>

        <div className={styles.container}>
          {user ? (
            <AudioRecorder />
          ) : (
            <div className={styles.card}>
              <h2>Connectez-vous pour commencer 🔐</h2>
              <p>Pour enregistrer et identifier des oiseaux, vous devez avoir un compte.</p>
              <div style={{ marginTop: '1.5rem' }}>
                <Link href="/login" className={styles.loginBtn}>
                  Accéder à l'application
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
