"use client"

import { useState, useRef, useEffect } from 'react'
import { saveRecording } from '@/app/actions/recording'
import { useRouter } from 'next/navigation'

export default function AudioRecorder() {
    const [isRecording, setIsRecording] = useState(false)
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
    const [recordingDuration, setRecordingDuration] = useState(0)
    const [isUploading, setIsUploading] = useState(false)
    const [analysisResult, setAnalysisResult] = useState<any | null>(null)

    const timerRef = useRef<NodeJS.Timeout | null>(null)

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [])

    const processRecording = async (audioBlob: Blob, duration: number) => {
        setIsUploading(true)
        try {
            const formData = new FormData()
            formData.append('audio', audioBlob, 'recording.webm')
            formData.append('duration', duration.toString())

            const result = await saveRecording(formData)

            if (result.success && result.species) {
                setAnalysisResult(result.species)
            }
        } catch (err: any) {
            console.error("Analysis error:", err)
            alert(`Une erreur est survenue: ${err.message}`)
        } finally {
            setIsUploading(false)
        }
    }

    const startRecording = async () => {
        const MAX_DURATION = 10 // Maximum 10 secondes d'enregistrement

        setAnalysisResult(null) // Reset previous result
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const recorder = new MediaRecorder(stream)
            const chunks: Blob[] = []

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data)
            }

            recorder.onstop = () => {
                const audioBlob = new Blob(chunks, { type: 'audio/webm' })
                // Auto-process immediately
                processRecording(audioBlob, recordingDuration)
            }

            recorder.start()
            setMediaRecorder(recorder)
            setIsRecording(true)

            setRecordingDuration(0)
            timerRef.current = setInterval(() => {
                setRecordingDuration(prev => {
                    const newDuration = prev + 1
                    // Arrêt automatique après MAX_DURATION secondes
                    if (newDuration >= MAX_DURATION) {
                        recorder.stop()
                        recorder.stream.getTracks().forEach(track => track.stop())
                        setIsRecording(false)
                        if (timerRef.current) clearInterval(timerRef.current)
                    }
                    return newDuration
                })
            }, 1000)

        } catch (error) {
            console.error("Error accessing microphone:", error)
            alert("Impossible d'accéder au microphone.")
        }
    }

    const stopRecording = () => {
        if (mediaRecorder && isRecording) {
            mediaRecorder.stop()
            mediaRecorder.stream.getTracks().forEach(track => track.stop())
            setIsRecording(false)
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }

    const formatTime = (seconds: number) => {
        const min = Math.floor(seconds / 60)
        const sec = seconds % 60
        return `${min}:${sec < 10 ? '0' : ''}${sec}`
    }

    // --- RENDER IMPL ---

    // 1. Loading State (Analysis in progress)
    if (isUploading) {
        return (
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1.5rem',
                padding: '3rem',
                background: 'var(--card-bg)',
                borderRadius: 'var(--radius-xl)',
                boxShadow: 'var(--shadow-lg)',
                border: '1px solid rgba(22, 163, 74, 0.1)'
            }}>
                <div className="spinner" style={{
                    width: '50px',
                    height: '50px',
                    border: '4px solid rgba(22, 163, 74, 0.15)',
                    borderLeftColor: '#16A34A',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                }} />
                <p style={{ fontWeight: '600', color: 'var(--primary)', fontSize: '1.1rem' }}>🔍 Analyse en cours...</p>
                <style jsx>{`
                    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                `}</style>
            </div>
        )
    }

    // 2. Result State (Bird Found) - Multi-Card Layout
    if (analysisResult) {
        const cardStyle = {
            background: 'var(--card-bg)',
            borderRadius: 'var(--radius-lg)',
            padding: '1.5rem',
            boxShadow: 'var(--shadow-md)',
            border: '1px solid rgba(22, 163, 74, 0.08)'
        }

        return (
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '1.5rem',
                width: '100%',
                animation: 'fadeIn 0.5s ease-out',
                padding: '0 1rem 2rem 1rem'
            }}>

                {/* CARD 1: Bird Identity - LEFT COLUMN (spans all rows) */}
                <div style={{
                    ...cardStyle,
                    padding: 0,
                    overflow: 'hidden',
                    gridRow: 'span 3'
                }}>
                    <div style={{ position: 'relative' }}>
                        <img
                            src={analysisResult.imageUrl}
                            alt={analysisResult.name}
                            style={{
                                width: '100%',
                                height: '350px',
                                objectFit: 'cover'
                            }}
                        />
                        <div style={{
                            position: 'absolute',
                            bottom: '12px',
                            right: '12px',
                            background: 'linear-gradient(135deg, #16A34A 0%, #22c55e 100%)',
                            padding: '10px 18px',
                            borderRadius: 'var(--radius-full)',
                            fontSize: '0.95rem',
                            fontWeight: '700',
                            color: 'white',
                            boxShadow: 'var(--shadow-primary)'
                        }}>
                            ✓ {analysisResult.confidence}% de confiance
                        </div>
                    </div>
                    <div style={{ padding: '1.5rem', textAlign: 'center' }}>
                        <h2 style={{ fontSize: '2rem', marginBottom: '0.3rem', color: 'var(--foreground)' }}>
                            {analysisResult.name}
                        </h2>
                        <p style={{ fontStyle: 'italic', color: '#64748b', fontSize: '1.1rem' }}>
                            {analysisResult.scientificName}
                        </p>
                        {analysisResult.family && (
                            <p style={{
                                color: 'var(--primary)',
                                fontSize: '0.9rem',
                                marginTop: '0.5rem',
                                background: 'rgba(22, 163, 74, 0.1)',
                                display: 'inline-block',
                                padding: '0.4rem 1.2rem',
                                borderRadius: 'var(--radius-full)',
                                fontWeight: '500'
                            }}>
                                {analysisResult.family}
                            </p>
                        )}
                    </div>

                    {/* Fun Facts inside bird card */}
                    {analysisResult.funFacts && (
                        <div style={{
                            margin: '0 1.5rem 1.5rem 1.5rem',
                            background: 'linear-gradient(135deg, rgba(22, 163, 74, 0.1), rgba(162, 173, 145, 0.15))',
                            padding: '1.25rem',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid rgba(22, 163, 74, 0.2)'
                        }}>
                            <div style={{ fontWeight: '600', marginBottom: '0.5rem', color: 'var(--primary)', fontSize: '0.9rem' }}>
                                💡 Le saviez-vous ?
                            </div>
                            <p style={{ color: 'var(--foreground)', lineHeight: '1.5', fontSize: '0.9rem' }}>
                                {analysisResult.funFacts}
                            </p>
                        </div>
                    )}

                    {/* New Recording Button inside bird card */}
                    <div style={{ padding: '0 1.5rem 1.5rem 1.5rem' }}>
                        <button
                            onClick={() => {
                                setAnalysisResult(null)
                                setRecordingDuration(0)
                            }}
                            style={{
                                background: 'linear-gradient(135deg, #16A34A 0%, #22c55e 100%)',
                                color: 'white',
                                border: 'none',
                                padding: '1rem 2rem',
                                borderRadius: 'var(--radius-md)',
                                fontSize: '1rem',
                                fontWeight: '700',
                                cursor: 'pointer',
                                width: '100%',
                                transition: 'all 0.2s',
                                boxShadow: 'var(--shadow-primary)'
                            }}
                        >
                            🎙️ Nouvel Enregistrement
                        </button>
                    </div>
                </div>

                {/* CARD 2: Physical Characteristics */}
                {(analysisResult.sizeCm || analysisResult.wingspanCm || analysisResult.weightG || analysisResult.lifespanYears) && (
                    <div style={cardStyle}>
                        <h3 style={{
                            fontSize: '1.1rem',
                            marginBottom: '1rem',
                            color: 'var(--foreground)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}>
                            📊 Caractéristiques physiques
                        </h3>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(2, 1fr)',
                            gap: '1rem'
                        }}>
                            {analysisResult.sizeCm && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    textAlign: 'center'
                                }}>
                                    <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>📏</div>
                                    <div style={{ fontWeight: 'bold', fontSize: '1.3rem', color: 'var(--foreground)' }}>
                                        {analysisResult.sizeCm} cm
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Taille</div>
                                </div>
                            )}
                            {analysisResult.wingspanCm && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    textAlign: 'center'
                                }}>
                                    <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>🦅</div>
                                    <div style={{ fontWeight: 'bold', fontSize: '1.3rem', color: 'var(--foreground)' }}>
                                        {analysisResult.wingspanCm} cm
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Envergure</div>
                                </div>
                            )}
                            {analysisResult.weightG && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    textAlign: 'center'
                                }}>
                                    <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>⚖️</div>
                                    <div style={{ fontWeight: 'bold', fontSize: '1.3rem', color: 'var(--foreground)' }}>
                                        {analysisResult.weightG}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Poids</div>
                                </div>
                            )}
                            {analysisResult.lifespanYears && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    textAlign: 'center'
                                }}>
                                    <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>⏱️</div>
                                    <div style={{ fontWeight: 'bold', fontSize: '1.3rem', color: 'var(--foreground)' }}>
                                        ~{analysisResult.lifespanYears} ans
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Durée de vie</div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* CARD 3: Habitat & Diet */}
                {(analysisResult.habitat || analysisResult.diet || analysisResult.distribution) && (
                    <div style={cardStyle}>
                        <h3 style={{
                            fontSize: '1.1rem',
                            marginBottom: '1rem',
                            color: 'var(--foreground)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}>
                            🌍 Habitat & Alimentation
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {analysisResult.habitat && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    display: 'flex',
                                    gap: '1rem',
                                    alignItems: 'flex-start'
                                }}>
                                    <span style={{ fontSize: '1.5rem' }}>🏠</span>
                                    <div>
                                        <div style={{ fontWeight: '600', color: 'var(--foreground)', marginBottom: '0.3rem' }}>
                                            Habitat
                                        </div>
                                        <div style={{ color: '#94a3b8', lineHeight: '1.5' }}>
                                            {analysisResult.habitat}
                                        </div>
                                    </div>
                                </div>
                            )}
                            {analysisResult.diet && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    display: 'flex',
                                    gap: '1rem',
                                    alignItems: 'flex-start'
                                }}>
                                    <span style={{ fontSize: '1.5rem' }}>🍽️</span>
                                    <div>
                                        <div style={{ fontWeight: '600', color: 'var(--foreground)', marginBottom: '0.3rem' }}>
                                            Régime alimentaire
                                        </div>
                                        <div style={{ color: '#94a3b8', lineHeight: '1.5' }}>
                                            {analysisResult.diet}
                                        </div>
                                    </div>
                                </div>
                            )}
                            {analysisResult.distribution && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    display: 'flex',
                                    gap: '1rem',
                                    alignItems: 'flex-start'
                                }}>
                                    <span style={{ fontSize: '1.5rem' }}>🗺️</span>
                                    <div>
                                        <div style={{ fontWeight: '600', color: 'var(--foreground)', marginBottom: '0.3rem' }}>
                                            Répartition géographique
                                        </div>
                                        <div style={{ color: '#94a3b8', lineHeight: '1.5' }}>
                                            {analysisResult.distribution}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* CARD 4: Behavior & Song */}
                {(analysisResult.behavior || analysisResult.songDescription) && (
                    <div style={cardStyle}>
                        <h3 style={{
                            fontSize: '1.1rem',
                            marginBottom: '1rem',
                            color: 'var(--foreground)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}>
                            🦜 Comportement & Chant
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {analysisResult.behavior && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    display: 'flex',
                                    gap: '1rem',
                                    alignItems: 'flex-start'
                                }}>
                                    <span style={{ fontSize: '1.5rem' }}>🦜</span>
                                    <div>
                                        <div style={{ fontWeight: '600', color: 'var(--foreground)', marginBottom: '0.3rem' }}>
                                            Comportement
                                        </div>
                                        <div style={{ color: '#94a3b8', lineHeight: '1.5' }}>
                                            {analysisResult.behavior}
                                        </div>
                                    </div>
                                </div>
                            )}
                            {analysisResult.songDescription && (
                                <div style={{
                                    background: 'var(--background)',
                                    padding: '1rem',
                                    borderRadius: '0.75rem',
                                    display: 'flex',
                                    gap: '1rem',
                                    alignItems: 'flex-start'
                                }}>
                                    <span style={{ fontSize: '1.5rem' }}>🎵</span>
                                    <div>
                                        <div style={{ fontWeight: '600', color: 'var(--foreground)', marginBottom: '0.3rem' }}>
                                            Chant
                                        </div>
                                        <div style={{ color: '#94a3b8', lineHeight: '1.5' }}>
                                            {analysisResult.songDescription}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </div>
        )
    }

    // 3. Initial State (Ready to Record)
    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2rem',
            padding: '3rem 2rem',
            background: 'var(--card-bg)',
            borderRadius: 'var(--radius-xl)',
            boxShadow: 'var(--shadow-lg)',
            width: '100%',
            maxWidth: '420px',
            transition: 'all 0.3s',
            border: '1px solid rgba(22, 163, 74, 0.1)'
        }}>
            <div style={{ textAlign: 'center', marginBottom: '0.5rem' }}>
                <h2 style={{
                    margin: 0,
                    fontSize: '1.5rem',
                    fontWeight: '700',
                    background: 'linear-gradient(135deg, #16A34A 0%, #22c55e 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                }}>
                    🐦 Identifier un oiseau
                </h2>
                <p style={{ margin: '0.5rem 0 0 0', color: 'var(--foreground-muted)', fontSize: '0.95rem' }}>
                    Enregistrez le chant pour l'analyser
                </p>
            </div>

            <div
                onClick={isRecording ? stopRecording : startRecording}
                style={{
                    width: '130px',
                    height: '130px',
                    borderRadius: '50%',
                    background: isRecording
                        ? 'linear-gradient(135deg, #dc2626, #ef4444)'
                        : 'linear-gradient(135deg, #16A34A, #22c55e)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: isRecording
                        ? '0 0 0 20px rgba(220, 38, 38, 0.15), 0 8px 25px rgba(220, 38, 38, 0.3)'
                        : '0 8px 30px rgba(22, 163, 74, 0.3)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: isRecording ? 'scale(1.08)' : 'scale(1)'
                }}
            >
                {isRecording ? (
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'white' }} />
                ) : (
                    <svg width="55" height="55" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                        <line x1="12" x2="12" y1="19" y2="22" />
                    </svg>
                )}
            </div>

            <div style={{ textAlign: 'center' }}>
                <div style={{
                    fontSize: '3rem',
                    fontWeight: '800',
                    fontVariantNumeric: 'tabular-nums',
                    color: isRecording ? '#dc2626' : 'var(--foreground)',
                    lineHeight: 1
                }}>
                    {formatTime(recordingDuration)}
                </div>
                <p style={{
                    marginTop: '0.75rem',
                    color: isRecording ? '#dc2626' : 'var(--foreground-muted)',
                    fontWeight: '500',
                    fontSize: '0.95rem'
                }}>
                    {isRecording ? '🔴 Enregistrement en cours... (max 10s)' : '🎙️ Appuyez pour enregistrer'}
                </p>
            </div>
        </div>
    )
}
