'use server'

import { createClient } from '@/utils/supabase/server'

const ML_API_URL = process.env.ML_API_URL || 'http://localhost:5000'

export async function saveRecording(formData: FormData) {
    const supabase = await createClient()

    // 1. Get User
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Utilisateur non connecté')

    const audioFile = formData.get('audio') as File
    const duration = formData.get('duration') // Optional, if you want to store it later

    if (!audioFile) throw new Error('Aucun fichier audio')

    // 2. Upload to Storage
    const fileName = `${user.id}/${Date.now()}.webm`
    const { data: uploadData, error: uploadError } = await supabase.storage
        .from('bird_recording')
        .upload(fileName, audioFile)

    if (uploadError) throw new Error(`Erreur upload: ${uploadError.message}`)

    // 3. Create Recording Entry in DB
    const { data: recording, error: recordingError } = await supabase
        .from('recordings')
        .insert({
            profile_id: user.id,
            audio_path: fileName
        })
        .select()
        .single()

    if (recordingError) throw new Error(`Erreur base de données: ${recordingError.message}`)

    // 4. Appel à l'API ML pour identification réelle
    let mlPrediction;
    try {
        const mlFormData = new FormData()
        mlFormData.append('audio', audioFile, 'recording.webm')

        const mlResponse = await fetch(`${ML_API_URL}/predict`, {
            method: 'POST',
            body: mlFormData
        })

        if (!mlResponse.ok) {
            throw new Error(`API ML erreur: ${mlResponse.statusText}`)
        }

        mlPrediction = await mlResponse.json()

        if (!mlPrediction.success) {
            throw new Error(mlPrediction.error || 'Erreur ML inconnue')
        }
    } catch (mlError) {
        console.error('Erreur API ML:', mlError)
        throw new Error(`Impossible de contacter l'API d'identification. Vérifiez que le serveur ML est démarré.`)
    }

    // 5. Trouver l'espèce correspondante en base
    const { data: species, error: speciesError } = await supabase
        .from('species')
        .select('*')
        .eq('scientific_name', mlPrediction.prediction.scientific_name)
        .single()

    if (speciesError || !species) {
        // Fallback: chercher par nom commun
        const { data: speciesByName } = await supabase
            .from('species')
            .select('*')
            .eq('common_name', mlPrediction.prediction.common_name)
            .single()

        if (!speciesByName) {
            throw new Error(`Espèce "${mlPrediction.prediction.common_name}" non trouvée en base. Exécutez seed_species.sql.`)
        }
        Object.assign(species || {}, speciesByName)
    }

    const selectedSpecies = species!

    // 6. Create Identification Entry
    const { error: identError } = await supabase
        .from('identifications')
        .insert({
            recording_id: recording.id,
            species_id: selectedSpecies.id,
            confidence_score: mlPrediction.prediction.confidence / 100
        })

    if (identError) throw new Error(`Erreur identification: ${identError.message}`)

    // 7. Return Data for UI with all species details
    return {
        success: true,
        recordingId: recording.id,
        species: {
            name: selectedSpecies.common_name,
            scientificName: selectedSpecies.scientific_name,
            description: selectedSpecies.description,
            imageUrl: selectedSpecies.image_url,
            confidence: mlPrediction.prediction.confidence,
            // Nouvelles informations détaillées
            family: selectedSpecies.family,
            sizeCm: selectedSpecies.size_cm,
            wingspanCm: selectedSpecies.wingspan_cm,
            weightG: selectedSpecies.weight_g,
            habitat: selectedSpecies.habitat,
            diet: selectedSpecies.diet,
            songDescription: selectedSpecies.song_description,
            behavior: selectedSpecies.behavior,
            lifespanYears: selectedSpecies.lifespan_years,
            funFacts: selectedSpecies.fun_facts,
            distribution: selectedSpecies.distribution
        },
        allPredictions: mlPrediction.all_predictions
    }
}
