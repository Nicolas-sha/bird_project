"""
API Flask pour l'identification d'oiseaux via modèle Keras
Le modèle reconnaît : Mésange bleue, Moineau domestique, Cigogne blanche
"""

import os
import io
import tempfile
import traceback
import numpy as np
import librosa
from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf

app = Flask(__name__)
CORS(app)  # Permet les requêtes depuis Next.js

# Configuration
MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'mon_modele_oiseaux.keras')
SAMPLE_RATE = 32000
DURATION = 5  # secondes, comme à l'entraînement

# Les 3 classes du modèle (dans l'ordre d'entraînement)
CLASSES = [
    {
        'id': 'mesange',
        'common_name': 'Mésange bleue',
        'scientific_name': 'Cyanistes caeruleus'
    },
    {
        'id': 'moineau',
        'common_name': 'Moineau domestique', 
        'scientific_name': 'Passer domesticus'
    },
    {
        'id': 'cigogne',
        'common_name': 'Cigogne blanche',
        'scientific_name': 'Ciconia ciconia'
    }
]

# Charger le modèle au démarrage
print(f"Chargement du modèle depuis: {MODEL_PATH}")
model = tf.keras.models.load_model(MODEL_PATH)
print("Modèle chargé avec succès!")
print(f"Input shape attendu: {model.input_shape}")


def audio_to_melspectrogram(audio_path):
    """
    Convertit un fichier audio en Mel-Spectrogramme
    exactement comme pendant l'entraînement
    Shape attendue par le modèle: (128, 313, 1)
    """
    print(f"Chargement audio depuis: {audio_path}")
    
    # Charger l'audio
    y, sr = librosa.load(audio_path, sr=SAMPLE_RATE, duration=DURATION)
    print(f"Audio chargé: {len(y)} samples, sr={sr}")
    
    # S'assurer que l'audio fait exactement 5 secondes
    target_length = SAMPLE_RATE * DURATION
    if len(y) < target_length:
        # Padding avec des zéros si trop court
        y = np.pad(y, (0, target_length - len(y)), mode='constant')
    else:
        # Tronquer si trop long
        y = y[:target_length]
    
    print(f"Audio après padding/truncate: {len(y)} samples")
    
    # Créer le Mel-Spectrogramme avec les mêmes paramètres que l'entraînement
    # hop_length détermine la largeur du spectrogramme
    # Pour obtenir 313 frames: hop_length = (SAMPLE_RATE * DURATION) / 313 ≈ 512
    hop_length = 512
    
    mel_spec = librosa.feature.melspectrogram(
        y=y, 
        sr=SAMPLE_RATE,
        n_mels=128,
        n_fft=2048,
        hop_length=hop_length,
        fmax=8000
    )
    
    print(f"Mel spec shape brute: {mel_spec.shape}")
    
    # Ajuster la largeur à 313 si nécessaire
    target_width = 313
    if mel_spec.shape[1] < target_width:
        # Padding
        pad_width = target_width - mel_spec.shape[1]
        mel_spec = np.pad(mel_spec, ((0, 0), (0, pad_width)), mode='constant')
    elif mel_spec.shape[1] > target_width:
        # Truncate
        mel_spec = mel_spec[:, :target_width]
    
    print(f"Mel spec après ajustement: {mel_spec.shape}")
    
    # Convertir en dB
    mel_spec_db = librosa.power_to_db(mel_spec, ref=np.max)
    
    # Normaliser entre 0 et 1
    if mel_spec_db.max() != mel_spec_db.min():
        mel_spec_db = (mel_spec_db - mel_spec_db.min()) / (mel_spec_db.max() - mel_spec_db.min())
    else:
        mel_spec_db = np.zeros_like(mel_spec_db)
    
    # Ajouter les dimensions pour le modèle (batch, height, width, channels)
    mel_spec_db = np.expand_dims(mel_spec_db, axis=(0, -1))
    
    print(f"Shape finale pour le modèle: {mel_spec_db.shape}")
    
    return mel_spec_db


def convert_webm_to_wav(webm_data):
    """
    Convertit un fichier WebM en WAV compatible avec librosa
    """
    from pydub import AudioSegment
    
    print(f"Conversion WebM -> WAV, taille données: {len(webm_data)} bytes")
    
    # Sauvegarder le WebM temporairement
    with tempfile.NamedTemporaryFile(suffix='.webm', delete=False) as webm_file:
        webm_file.write(webm_data)
        webm_path = webm_file.name
    
    print(f"WebM sauvegardé: {webm_path}")
    
    try:
        # Convertir en WAV
        audio = AudioSegment.from_file(webm_path, format='webm')
        print(f"Audio chargé par pydub: {len(audio)}ms")
        
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as wav_file:
            wav_path = wav_file.name
            audio.export(wav_path, format='wav')
            
        print(f"WAV exporté: {wav_path}")
        return wav_path
    finally:
        # Nettoyer le fichier WebM temporaire
        if os.path.exists(webm_path):
            os.unlink(webm_path)


@app.route('/health', methods=['GET'])
def health():
    """Endpoint de santé pour vérifier que l'API fonctionne"""
    return jsonify({'status': 'ok', 'model_loaded': model is not None})


@app.route('/predict', methods=['POST'])
def predict():
    """
    Endpoint principal pour identifier un oiseau
    Attend un fichier audio (webm, wav, mp3, etc.)
    """
    print("=== Nouvelle requête /predict ===")
    
    if 'audio' not in request.files:
        print("Erreur: pas de fichier audio")
        return jsonify({'error': 'Aucun fichier audio fourni'}), 400
    
    audio_file = request.files['audio']
    print(f"Fichier reçu: {audio_file.filename}")
    
    if audio_file.filename == '':
        print("Erreur: fichier vide")
        return jsonify({'error': 'Fichier vide'}), 400
    
    wav_path = None
    try:
        # Lire les données audio
        audio_data = audio_file.read()
        print(f"Données audio lues: {len(audio_data)} bytes")
        
        # Déterminer le format et convertir si nécessaire
        filename = audio_file.filename.lower() if audio_file.filename else 'unknown.webm'
        print(f"Format détecté: {filename}")
        
        if filename.endswith('.webm') or 'webm' in filename:
            wav_path = convert_webm_to_wav(audio_data)
        else:
            # Pour les autres formats, sauvegarder temporairement
            suffix = '.' + filename.split('.')[-1] if '.' in filename else '.wav'
            with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as f:
                f.write(audio_data)
                wav_path = f.name
                print(f"Fichier temp créé: {wav_path}")
        
        # Convertir en Mel-Spectrogramme
        mel_spec = audio_to_melspectrogram(wav_path)
        
        # Faire la prédiction
        print("Exécution de la prédiction...")
        predictions = model.predict(mel_spec, verbose=0)
        print(f"Prédictions brutes: {predictions}")
        
        # Obtenir la classe prédite et le score de confiance
        predicted_class = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class])
        
        # Récupérer les infos de l'espèce
        species = CLASSES[predicted_class]
        
        print(f"Résultat: {species['common_name']} ({confidence*100:.2f}%)")
        
        return jsonify({
            'success': True,
            'prediction': {
                'species_id': species['id'],
                'common_name': species['common_name'],
                'scientific_name': species['scientific_name'],
                'confidence': round(confidence * 100, 2)
            },
            'all_predictions': {
                CLASSES[i]['common_name']: round(float(predictions[0][i]) * 100, 2)
                for i in range(len(CLASSES))
            }
        })
                
    except Exception as e:
        error_details = traceback.format_exc()
        print(f"ERREUR DÉTAILLÉE:\n{error_details}")
        return jsonify({
            'error': f'Erreur lors de l\'analyse: {str(e)}',
            'details': error_details
        }), 500
    finally:
        # Nettoyer le fichier temporaire
        if wav_path and os.path.exists(wav_path):
            os.unlink(wav_path)


if __name__ == '__main__':
    print("Démarrage de l'API d'identification d'oiseaux...")
    print(f"Classes reconnues: {[c['common_name'] for c in CLASSES]}")
    app.run(host='0.0.0.0', port=5001, debug=True)
