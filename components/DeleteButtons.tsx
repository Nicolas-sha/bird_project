'use client'

import { useState } from 'react'
import { deleteRecording, deleteAllRecordings } from '@/app/actions/delete'
import styles from './DeleteButtons.module.css'

interface DeleteButtonProps {
    recordingId: string
}

export function DeleteButton({ recordingId }: DeleteButtonProps) {
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDelete = async () => {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cet enregistrement ?')) {
            return
        }

        setIsDeleting(true)
        try {
            await deleteRecording(recordingId)
        } catch (error) {
            alert('Erreur lors de la suppression')
            console.error(error)
        } finally {
            setIsDeleting(false)
        }
    }

    return (
        <button
            onClick={handleDelete}
            disabled={isDeleting}
            className={styles.deleteBtn}
            title="Supprimer"
        >
            {isDeleting ? '...' : '🗑️'}
        </button>
    )
}

export function DeleteAllButton() {
    const [isDeleting, setIsDeleting] = useState(false)

    const handleDeleteAll = async () => {
        if (!confirm('⚠️ Êtes-vous sûr de vouloir supprimer TOUS vos enregistrements ? Cette action est irréversible.')) {
            return
        }

        setIsDeleting(true)
        try {
            const result = await deleteAllRecordings()
            if (result.count === 0) {
                alert('Aucun enregistrement à supprimer')
            }
        } catch (error) {
            alert('Erreur lors de la suppression')
            console.error(error)
        } finally {
            setIsDeleting(false)
        }
    }

    return (
        <button
            onClick={handleDeleteAll}
            disabled={isDeleting}
            className={styles.deleteAllBtn}
        >
            {isDeleting ? 'Suppression...' : '🗑️ Tout supprimer'}
        </button>
    )
}
