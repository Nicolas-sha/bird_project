-- Seed Data for Species Table
-- Run this in Supabase SQL Editor to populate initial data
-- Ces 3 espèces correspondent au modèle ML d'identification

-- D'abord supprimer les anciennes espèces
DELETE FROM public.species;

-- Insérer les 3 espèces reconnues par le modèle
INSERT INTO public.species (common_name, scientific_name, description, image_url)
VALUES
  (
    'Mésange bleue', 
    'Cyanistes caeruleus', 
    'Petite mésange colorée avec une calotte bleue, des joues blanches et un ventre jaune. Très vive et acrobatique.', 
    'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Eurasian_blue_tit_Lancashire.jpg/1200px-Eurasian_blue_tit_Lancashire.jpg'
  ),
  (
    'Moineau domestique', 
    'Passer domesticus', 
    'Oiseau très commun, sociable et bruyant. Le mâle a une calotte grise et une bavette noire.', 
    'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Passer_domesticus_male_15.jpg/1200px-Passer_domesticus_male_15.jpg'
  ),
  (
    'Cigogne blanche', 
    'Ciconia ciconia', 
    'Grand échassier blanc et noir avec un long bec rouge orangé. Construit de grands nids sur les toits et cheminées.', 
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Ciconia_ciconia_-_01.jpg/1200px-Ciconia_ciconia_-_01.jpg'
  )
ON CONFLICT (scientific_name) DO NOTHING;
