# Nœuds personnalisés pour ComfyUI
# AdNovea (ADN)

Ces nœuds sont écrits par ADN pour offrir de nouvelles fonctionnalités de chargement, de sauvegarde, de métadonnées et de traitement d'images.

---

## Catégories

### IMAGE
* **Image Loader (ADN)** : Chargement d'une image unique avec sélection de sous-dossier et aperçu miniature.
* **Batch Image Loader (ADN)** : Chargement séquentiel d'un dossier complet (image par image) avec mode TEST par index.
* **Image Saver (ADN)** : Sauvegarde d'images avec gestion du sous-dossier, du préfixe, des métadonnées et de la qualité JPEG/TIFF.

### IMAGE / Couleur
* **Image Correction Calculator (ADN)** : Permet d'optimiser et de calculer les paramètres de correction de l'image en utilisant un VLM Ollama.
* **Image Restoration (ADN)** : Restauration d'anciennes diapositives et photos en utilisant les paramètres calculés de l'image.

### IMAGE / Analyse
* **Image Metrics (ADN)** : Calcule les paramètres de l'image : luminosité, contraste, gamma, couleurs, décalage, seuils et saturation.

### IMAGE / Data
* **EXIF Metadata (ADN)** : Permet d'injecter la date, le titre, la ville et les coordonnées GPS en EXIF/XMP dans un fichier à sauvegarder.
* **Get OSM coordinates (ADN)** : Récupère les coordonnées géographiques (latitude/longitude) d'un lieu via OpenStreetMap (OSM).

### IMAGE / Web
* **Image Web Preview (ADN)** : Permet d'afficher et de diffuser les images en temps réel dans un navigateur Internet.

---

## Installation

1. Copier le dossier **comfyui-ADN-tools** dans le répertoire **custom\_nodes**.
2. Redémarrer ComfyUI.
3. Rafraîchir le navigateur (`CTRL + F5`).
4. Rechercher les nœuds **(ADN)** dans la liste des nœuds.

---

## Usage

* Consulter l'aide intégrée affichée pour chaque nœud en cliquant sur l'icône **Infos** (`i`).
