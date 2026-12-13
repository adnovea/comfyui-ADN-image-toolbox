# Image Correction Calculator (ADN)

**Identifiant du node :** `ADN_Image_Optimization_Node`  
**Catégorie :** `ADN/Image color`

## Présentation
**Image Correction Calculator (ADN)** (`ADN_Image_Optimization_Node`) fusionne les statistiques radiométriques objectives (issues de `ADN_Image_Analysis_Node`) avec le diagnostic sémantique d'un modèle Vision-Langage (tel qu'Ollama) afin de calculer et borner les paramètres de restauration d'image au format JSON pour **Image Restoration (ADN)** (`ADN_Image_Processing_Node`).

---

## Entrées et Sorties

| Direction | Nom du port | Type | Description |
| :--- | :--- | :--- | :--- |
| **Entrée requise** | `metrics_in` | `STRING` | Chaîne JSON contenant les métriques radiométriques brutes (`mean_luma`, `std_luma`, `p01`, `p99`, moyennes RVB, `lap_std`, `mean_sat`). |
| **Entrée optionnelle** | `ollama_result` | `STRING` | Diagnostic JSON retourné par un VLM décrivant le type de scène, l'exposition, le contraste, la dominante couleur, le voile, le grain et la netteté. |
| **Sortie** | `corrections_out` | `STRING` | Chaîne JSON contenant les 13 paramètres de correction bornés prêts pour `ADN_ImageProcessing`. |

---

## Paramètres calculés en sortie (`corrections_out`)

### Tonalité et Exposition
* **`brightness`** (`-0.50` à `+0.50`, défaut `0.00`) : Décale la luminance globale vers la cible de la scène (`0.22` pour les scènes de nuit, `0.62` pour la neige lumineuse, `0.48` en lumière du jour).
* **`contrast`** (`0.50` à `2.00`, défaut `1.00`) : Étend ou compresse le contraste des tons moyens selon l'écart-type mesuré (`std_luma`) et le diagnostic du VLM.
* **`gamma`** (`0.20` à `3.00`, défaut `1.00`) : Ajuste la courbe gamma des tons moyens (`> 1.0` éclaircit les ombres/tons moyens ; `< 1.0` assombrit).

### Balance des couleurs 6 axes
* **`cyan_red_balance`** (`-0.80` à `+1.50`, défaut `0.00`) : Corrige les dominantes rouge ou cyan (`-` ajoute du Cyan, `+` ajoute du Rouge).
* **`magenta_green_balance`** (`-0.80` à `+1.50`, défaut `0.00`) : Corrige les dominantes verte ou magenta (`-` ajoute du Magenta, `+` ajoute du Vert).
* **`yellow_blue_balance`** (`-0.80` à `+1.50`, défaut `0.00`) : Corrige les dominantes bleue ou jaune (`-` ajoute du Jaune/chaleur, `+` ajoute du Bleu/froideur).
* *Garde-fous sémantiques :* Préserve automatiquement les teintes bleues/cyan naturelles lorsque `sky_or_water_dominant` est actif (`true`), et atténue les dérives vertes/bleues lorsque `has_skin_tones` est détecté.

### Bruit, Netteté et Contraste local
* **`noise_reduction`** (`0` à `10`, défaut `0`) : Combine l'évaluation du grain par le VLM (`70 %`) et la variance laplacienne (`30 %`) pour doser le débruitage luminance/chrominance.
* **`edge_sharpening`** (`0.00` à `2.50`, défaut `0.00`) : Définit l'accentuation des contours (masque flou), automatiquement réduite en cas de fort débruitage (`>= 6`) ou de présence de tons chair.
* **`local_contrast_clahe`** (`0.00` à `5.00`, défaut `0.00`) : Définit le contraste local adaptatif (CLAHE), adouci de `30 %` sur les portraits/tons chair.

### Niveaux et Saturation
* **`black_level_offset`** (`-0.30` à `+0.30`, défaut `0.00`) : Décale le point noir (`+` supprime le voile atmosphérique ou de vieillissement selon `p01` ; `-` renforce les noirs sur les images sous-exposées).
* **`black_threshold_pct`** (`0.00` à `10.00`, défaut `1.00`) : Seuil d'écrêtage bas en pourcentage (`0.2 %` la nuit, `1.5 %` en cas de voile fort, `1.0 %` standard).
* **`white_threshold_pct`** (`90.00` à `100.00`, défaut `99.00`) : Seuil d'écrêtage haut en pourcentage (`99.8 %` sur la neige, `98.5 %` sur tirages très délavés, `99.0 %` standard).
* **`global_saturation`** (`0.00` à `2.00`, défaut `1.00`) : Ajuste la saturation globale dans l'espace CIE LAB vers une cible équilibrée (`0.32`–`0.36`), plafonnée à `1.18` en présence de tons chair.
