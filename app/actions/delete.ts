'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function deleteRecording(recordingId: string) {
    const supabase = await createClient()

    // 1. Get User
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Utilisateur non connecté')

    // 2. Get the recording to verify ownership and get audio_path
    const { data: recording, error: fetchError } = await supabase
        .from('recordings')
        .select('id, audio_path, profile_id')
        .eq('id', recordingId)
        .single()

    if (fetchError || !recording) {
        throw new Error('Enregistrement non trouvé')
    }

    // Verify ownership
    if (recording.profile_id !== user.id) {
        throw new Error('Non autorisé à supprimer cet enregistrement')
    }

    // 3. Delete identifications first (foreign key constraint)
    const { error: identError } = await supabase
        .from('identifications')
        .delete()
        .eq('recording_id', recordingId)

    if (identError) {
        console.error('Erreur suppression identifications:', identError)
        throw new Error('Erreur lors de la suppression des identifications')
    }

    // 4. Delete the audio file from storage
    if (recording.audio_path) {
        const { error: storageError } = await supabase.storage
            .from('bird_recording')
            .remove([recording.audio_path])

        if (storageError) {
            console.error('Erreur suppression fichier:', storageError)
            // Continue even if file deletion fails
        }
    }

    // 5. Delete the recording from DB
    const { error: deleteError } = await supabase
        .from('recordings')
        .delete()
        .eq('id', recordingId)

    if (deleteError) {
        throw new Error('Erreur lors de la suppression de l\'enregistrement')
    }

    // 6. Revalidate the dashboard page
    revalidatePath('/dashboard')

    return { success: true }
}

export async function deleteAllRecordings() {
    const supabase = await createClient()

    // 1. Get User
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Utilisateur non connecté')

    // 2. Get all user's recordings
    const { data: recordings, error: fetchError } = await supabase
        .from('recordings')
        .select('id, audio_path')
        .eq('profile_id', user.id)

    if (fetchError) {
        throw new Error('Erreur lors de la récupération des enregistrements')
    }

    if (!recordings || recordings.length === 0) {
        return { success: true, count: 0 }
    }

    const recordingIds = recordings.map(r => r.id)
    const audioPaths = recordings.map(r => r.audio_path).filter(Boolean)

    // 3. Delete all identifications for these recordings
    const { error: identError } = await supabase
        .from('identifications')
        .delete()
        .in('recording_id', recordingIds)

    if (identError) {
        console.error('Erreur suppression identifications:', identError)
        throw new Error('Erreur lors de la suppression des identifications')
    }

    // 4. Delete all audio files from storage
    if (audioPaths.length > 0) {
        const { error: storageError } = await supabase.storage
            .from('bird_recording')
            .remove(audioPaths)

        if (storageError) {
            console.error('Erreur suppression fichiers:', storageError)
            // Continue even if file deletion fails
        }
    }

    // 5. Delete all recordings from DB
    const { error: deleteError } = await supabase
        .from('recordings')
        .delete()
        .eq('profile_id', user.id)

    if (deleteError) {
        throw new Error('Erreur lors de la suppression des enregistrements')
    }

    // 6. Revalidate the dashboard page
    revalidatePath('/dashboard')

    return { success: true, count: recordings.length }
}
