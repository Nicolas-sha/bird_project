import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import styles from './dashboard.module.css'
import { DeleteButton, DeleteAllButton } from '@/components/DeleteButtons'

export default async function Dashboard() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const { data: userRecordings, error: userError } = await supabase
        .from('recordings')
        .select(`
        id,
        audio_path,
        created_at,
        identifications (
            confidence_score,
            species (
                common_name,
                scientific_name,
                image_url
            )
        )
    `)
        .eq('profile_id', user.id)
        .order('created_at', { ascending: false })

    const hasRecordings = userRecordings && userRecordings.length > 0

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>
                    Mes Découvertes 🦜
                </h1>
                {hasRecordings && (
                    <DeleteAllButton />
                )}
            </div>

            <div className={styles.grid}>
                {userRecordings?.map((recording: any) => {
                    const identification = recording.identifications?.[0]
                    const species = identification?.species

                    return (
                        <div key={recording.id} className={styles.card}>
                            <div className={styles.imageContainer}>
                                <DeleteButton recordingId={recording.id} />
                                {species?.image_url ? (
                                    <img src={species.image_url} alt={species.common_name} className={styles.birdImage} />
                                ) : (
                                    <div className={styles.placeholderImage}>?</div>
                                )}
                                <span className={styles.confidence}>
                                    {Math.round(identification?.confidence_score * 100)}% de confiance
                                </span>
                            </div>

                            <div className={styles.cardContent}>
                                <h2>{species?.common_name || 'Oiseau inconnu'}</h2>
                                <p className={styles.scientific}>{species?.scientific_name}</p>

                                <div className={styles.audioPlayer}>
                                    <audio
                                        controls
                                        src={`https://vchjiypozdtqdimighny.supabase.co/storage/v1/object/public/bird_recording/${recording.audio_path}`}
                                        className={styles.audio}
                                    />
                                </div>

                                <p className={styles.date}>
                                    {new Date(recording.created_at).toLocaleDateString('fr-FR', {
                                        day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
                                    })}
                                </p>
                            </div>
                        </div>
                    )
                })}

                {!hasRecordings && (
                    <div className={styles.emptyState}>
                        <p>Vous n'avez pas encore enregistré d'oiseau.</p>
                        <Link href="/" className={styles.primaryBtn}>Commencer</Link>
                    </div>
                )}
            </div>
        </div>
    )
}
