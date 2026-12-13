# Image Loader (ADN)

**Identifiant du node :** `ADN_Image_Loader_Node`  
**Catégorie :** `ADN/Image io`

## Présentation
**Image Loader (ADN)** (`ADN_Image_Loader_Node`) charge une image unique depuis n'importe quel sous-dossier des répertoires `input/`, `output/` ou `temp/` de ComfyUI. Il applique automatiquement la rotation d'orientation EXIF, affiche une vignette intégrée sur le nœud ainsi qu'un aperçu au survol dans la liste déroulante, et extrait les métadonnées EXIF, XMP et PNG intégrées au format JSON standardisé.

---

## Entrées et Sorties

| Direction | Nom du port | Type | Description |
| :--- | :--- | :--- | :--- |
| **Entrée requise** | `sub_folder` | `COMBO` | Chemin du dossier cible parmi `input/`, `output/` ou `temp/` (défaut : `input/`). Filtre dynamiquement la liste `image_file`. |
| **Entrée requise** | `image_file` | `COMBO` | Nom du fichier image à charger (supporte `.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff`, `.webp` ainsi que l'import direct depuis l'interface). |
| **Sortie** | `image` | `IMAGE` | Tenseur image RVB normalisé entre `[0.0, 1.0]` (`[1, H, W, 3]`) avec correction automatique de l'orientation EXIF. |
| **Sortie** | `file_name` | `STRING` | Nom de base du fichier chargé (extension incluse). |
| **Sortie** | `metadata_json` | `STRING` | Chaîne JSON standardisée contenant les métadonnées extraites (`date`, `title`, `description`, `city`, `country`, `latitude`, `longitude`), ou vide si aucune n'est trouvée. |

---

## Réglages des paramètres

* **`sub_folder`** (Liste déroulante, défaut `input/`) :
  * Permet de choisir le répertoire source (`input`, `input/<sous-dossier>`, `output`, `output/<sous-dossier>`, `temp` ou `temp/<sous-dossier>`).
  * Modifier cette valeur met immédiatement à jour la liste déroulante `image_file` ainsi que la vignette affichée sur le nœud.
* **`image_file`** (Liste déroulante + bouton d'import) :
  * Liste tous les fichiers images compatibles présents dans le `sub_folder` sélectionné (`no_image.jpg` si le dossier est vide).
  * Le survol d'un nom de fichier dans la liste affiche une imagette flottante ; le bouton d'import permet de téléverser un fichier local vers ComfyUI.
