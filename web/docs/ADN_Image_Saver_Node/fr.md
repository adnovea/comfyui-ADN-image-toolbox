# Image Saver (ADN)

**Identifiant du node :** `ADN_Image_Saver_Node`  
**Catégorie :** `ADN/Image io`

## Présentation
**Image Saver (ADN)** (`ADN_Image_Saver_Node`) enregistre des images uniques ou des lots d'images dans les sous-dossiers `output/`, `input/` ou `temp/` aux formats PNG, JPEG ou WebP. Il intègre le workflow ComfyUI ainsi que les métadonnées standardisées EXIF, XMP et PNG, évite tout écrasement grâce à une numérotation incrémentale et propose un mode aperçu sans sauvegarde sur disque.

---

## Entrées et Sorties

| Direction | Nom du port | Type | Description |
| :--- | :--- | :--- | :--- |
| **Entrée requise** | `image` | `IMAGE` | Image unique ou lot d'images (`[B, H, W, C]`) à enregistrer ou prévisualiser. |
| **Entrée requise** | `file_name` | `STRING` | Nom de base du fichier de sortie (défaut : `"image"`). Toute extension existante est retirée automatiquement. |
| **Entrée requise** | `output_subfolder` | `COMBO` | Dossier de destination parmi `output/`, `input/` ou `temp/` (défaut : `output/`). |
| **Entrée requise** | `file_prefix` | `STRING` | Préfixe optionnel ajouté devant le nom du fichier (défaut : `""`). |
| **Entrée requise** | `file_type` | `COMBO` | Format d'export : `png`, `jpeg` ou `webp` (défaut : `jpeg`). |
| **Entrée requise** | `compression_quality` | `INT` | Qualité d'encodage pour JPEG et WebP (défaut : `95`, plage : `50` à `100`). |
| **Entrée requise** | `enable_save` | `BOOLEAN` | Active l'écriture sur disque (`True`) ou exécute un aperçu sans sauvegarde (`False`). |
| **Entrée requise** | `save_workflow` | `BOOLEAN` | Intègre le workflow et le prompt ComfyUI dans les métadonnées du fichier (défaut : `True`). |
| **Entrée optionnelle** | `metadata_json` | `STRING` | Chaîne JSON de métadonnées standardisées (`date`, `title`, `description`, `city`, `country`, `latitude`, `longitude`). |
| **Sortie** | `file_path` | `STRING` | Chemin complet du fichier enregistré (préfixé par `[NOT SAVED]` lorsque `enable_save` est désactivé). |

---

## Réglages des paramètres

* **`file_name` et `file_prefix`** (Chaînes de texte) :
  * Forment le nom `<file_prefix><file_name>.<ext>`. Si un fichier porte déjà ce nom, un suffixe incrémental (`_[1]`, `_[2]`, ...) est ajouté automatiquement pour éviter tout écrasement.
* **`output_subfolder`** (Liste déroulante, défaut `output/`) :
  * Sélectionne le sous-dossier cible dans `ComfyUI/output`, `input` ou `temp`.
* **`file_type`** (`png` / `jpeg` / `webp`, défaut `jpeg`) :
  * **`png`** : Compression sans perte avec blocs texte PNG (`Title`, `Description`, `City`, `Country`, `GPS`, `workflow`) et EXIF.
  * **`jpeg`** : Sous-échantillonnage haute fidélité `4:4:4` (`subsampling=0`) avec métadonnées binaires EXIF et Adobe XMP.
  * **`webp`** : Encodage WebP (`method=4`) avec intégration EXIF et XMP.
* **`compression_quality`** (Entier, `50`–`100`, défaut `95`) :
  * Règle la qualité de compression pour les formats `jpeg` et `webp` (ignoré pour `png`).
* **`enable_save`** (Interrupteur booléen, défaut `True`) :
  * **`True` (`ACTIVE (Save to disk)`)** : Enregistre les fichiers finaux avec toutes leurs métadonnées dans `output_subfolder`.
  * **`False` (`INACTIVE (Preview only)`)** : Génère des aperçus légers dans `ComfyUI/temp` pour affichage dans l'interface sans écrire sur le disque.
* **`save_workflow`** (Booléen, défaut `True`) :
  * Intègre le graphe ComfyUI dans les champs texte PNG ou le tag EXIF `UserComment` (bascule automatiquement sur le workflow seul si la taille dépasse la limite EXIF de 64 Ko).
