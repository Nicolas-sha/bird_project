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
                setRecordingDuration(prev => prev + 1)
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
                gap: '1rem',
                padding: '3rem',
                background: 'var(--card-bg)',
                borderRadius: '1.5rem',
                boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)'
            }}>
                <div className="spinner" style={{
                    width: '40px',
                    height: '40px',
                    border: '4px solid rgba(0,0,0,0.1)',
                    borderLeftColor: 'var(--primary)',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                }} />
                <p style={{ fontWeight: 'bold', color: 'var(--primary)' }}>Analyse en cours...</p>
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
            borderRadius: '1rem',
            padding: '1.5rem',
            boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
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
                            background: 'rgba(16, 185, 129, 0.95)',
                            padding: '8px 16px',
                            borderRadius: '25px',
                            fontSize: '1rem',
                            fontWeight: 'bold',
                            color: 'white',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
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
                                background: 'rgba(14, 165, 233, 0.1)',
                                display: 'inline-block',
                                padding: '0.3rem 1rem',
                                borderRadius: '20px'
                            }}>
                                {analysisResult.family}
                            </p>
                        )}
                    </div>

                    {/* Fun Facts inside bird card */}
                    {analysisResult.funFacts && (
                        <div style={{
                            margin: '0 1.5rem 1.5rem 1.5rem',
                            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.15), rgba(16, 185, 129, 0.15))',
                            padding: '1rem',
                            borderRadius: '0.75rem',
                            border: '1px solid rgba(14, 165, 233, 0.3)'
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
                                background: 'var(--primary)',
                                color: 'white',
                                border: 'none',
                                padding: '1rem 2rem',
                                borderRadius: '1rem',
                                fontSize: '1rem',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                width: '100%',
                                transition: 'all 0.2s',
                                boxShadow: '0 4px 15px rgba(14, 165, 233, 0.3)'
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
            borderRadius: '2rem',
            boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)',
            width: '100%',
            maxWidth: '400px',
            transition: 'all 0.3s'
        }}>
            <div
                onClick={isRecording ? stopRecording : startRecording}
                style={{
                    width: '120px',
                    height: '120px',
                    borderRadius: '50%',
                    background: isRecording ? '#ef4444' : 'var(--primary)', // Red when recording, Blue when idle
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: isRecording ? '0 0 0 20px rgba(239, 68, 68, 0.2)' : '0 10px 20px rgba(14, 165, 233, 0.3)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: isRecording ? 'scale(1.1)' : 'scale(1)'
                }}
            >
                {isRecording ? (
                    <div style={{ width: '30px', height: '30px', borderRadius: '6px', background: 'white' }} />
                ) : (
                    <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                        <line x1="12" x2="12" y1="19" y2="22" />
                    </svg>
                )}
            </div>

            <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', fontVariantNumeric: 'tabular-nums', color: 'var(--foreground)' }}>
                    {formatTime(recordingDuration)}
                </div>
                <p style={{ marginTop: '0.5rem', color: isRecording ? '#ef4444' : '#64748b', fontWeight: '500' }}>
                    {isRecording ? 'Enregistrement en cours...' : 'Appuyez pour enregistrer'}
                </p>
            </div>
        </div>
    )
}
