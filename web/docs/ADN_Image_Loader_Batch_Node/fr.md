# Batch Image Loader (ADN) 

**Identifiant du node :** `ADN_Image_Loader_Batch_Node`  
**Catégorie :** `ADN/Image io`

## Présentation
**Batch Image Loader (ADN)** (`ADN_Image_Loader_Batch_Node`) charge séquentiellement les images une par une depuis un sous-dossier des répertoires `input/`, `output/` ou `temp/` de ComfyUI à l'aide d'une indexation commençant à `1`. Il permet aussi bien de tester une image isolée que d'enchaîner automatiquement l'exécution du workflow sur tout ou partie d'un dossier, tout en affichant un aperçu sur le nœud et en extrayant les métadonnées EXIF, XMP et PNG.

---

## Entrées et Sorties

| Direction | Nom du port | Type | Description |
| :--- | :--- | :--- | :--- |
| **Entrée requise** | `sub_folder` | `COMBO` | Chemin du dossier source parmi `input/`, `output/` ou `temp/` (défaut : `input/`). |
| **Entrée requise** | `process_batch` | `BOOLEAN` | Bascule entre le mode **TEST** sur une image (`False`) et l'enchaînement automatique **BATCH** (`True`). |
| **Entrée requise** | `image_start` | `INT` | Index de départ (base `1`) de la première image à charger (défaut : `1`, plage : `1` à `999999`). |
| **Entrée requise** | `image_number` | `INT` | Nombre maximal d'images à traiter en mode batch (défaut : `-1` pour tout le reste du dossier, plage : `-1` à `999999`). |
| **Sortie** | `image` | `IMAGE` | Tenseur image RVB normalisé entre `[0.0, 1.0]` (`[1, H, W, 3]`) avec correction automatique d'orientation EXIF. |
| **Sortie** | `file_name` | `STRING` | Nom du fichier image en cours de traitement (extension incluse). |
| **Sortie** | `metadata_json` | `STRING` | Chaîne JSON standardisée contenant les métadonnées extraites (`date`, `title`, `description`, `city`, `country`, `latitude`, `longitude`). |
| **Sortie** | `switch` | `BOOLEAN` | Renvoie `True` pendant l'exécution en mode batch, ou `False` en mode test / lorsque la fin du lot est atteinte. |

---

## Réglages des paramètres

* **`sub_folder`** (Liste déroulante, défaut `input/`) :
  * Sélectionne le dossier contenant la séquence triée d'images (`.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff`, `.webp`).
* **`process_batch`** (Interrupteur booléen, défaut `False`) :
  * **`False` (`TEST (1 image by index)`)** : Charge uniquement l'image située à `image_start` sans relancer le workflow.
  * **`True` (`BATCH (Auto-chain)`)** : Ajoute automatiquement l'image suivante dans la file d'exécution de ComfyUI jusqu'à atteindre `image_number` ou la fin du dossier.
* **`image_start`** (Entier, défaut `1`, min `1`) :
  * Position (commençant à `1`) de la première image à traiter (`1` = premier fichier par ordre alphabétique). Modifier cette valeur actualise en direct la vignette sur le nœud.
* **`image_number`** (Entier, défaut `-1`, min `-1`) :
  * **`-1`** : Traite toutes les images depuis `image_start` jusqu'à la fin du dossier.
  * **`N > 0`** : Arrête le lot après avoir traité `N` images à partir de `image_start`.
  * **`0`** : Ignore le traitement et renvoie immédiatement `switch = False`.
