# Image Restoration (ADN)

**Identifiant du node :** `ADN_Image_Processing_Node`  
**Catégorie :** `ADN/Image color`

Restaure et améliore la tonalité de l'image, la balance des couleurs sur 6 axes, la netteté et le contraste local.

## Tonalité & Exposition
- **brightness** (`-0.50` à `+0.50`, défaut `0.0`) : Éclaircit ou assombrit globalement l'image.
- **contrast** (`0.50` à `2.00`, défaut `1.0`) : Étend ou compresse le contraste des tons moyens.
- **gamma** (`0.20` à `3.00`, défaut `1.0`) : Ajuste la courbe des tons moyens (`> 1.0` éclaircit).

## Balance des couleurs sur 6 axes
- **cyan_red_balance** (`-0.80` à `+1.50`) : `(-)` ajoute du Cyan / `(+)` ajoute du Rouge.
- **magenta_green_balance** (`-0.80` à `+1.50`) : `(-)` ajoute du Magenta / `(+)` ajoute du Vert.
- **yellow_blue_balance** (`-0.80` à `+1.50`) : `(-)` ajoute du Jaune (chaud) / `(+)` ajoute du Bleu (froid).

## Bruit, Netteté & Contraste local
- **noise_reduction** (`0` à `10`, défaut `0`) : Réduit le bruit JPEG ou le grain de film sans flouter les contours.
- **edge_sharpening** (`0.0` à `2.5`, défaut `0.0`) : Améliore le piqué des contours via un masque flou (unsharp mask).
- **local_contrast_clahe** (`0.0` à `5.0`, défaut `0.0`) : Contraste local adaptatif doux (`0` = désactivé).

## Niveaux & Saturation
- **black_level_offset** (`-0.30` à `+0.30`, défaut `0.0`) : Décale le point noir (`+` supprime le voile terne, `-` débouche les ombres).
- **black_threshold_pct / white_threshold_pct** (`0.0` / `100.0`) : Étire automatiquement les percentiles des noirs et des blancs (`%`).
- **global_saturation** (`0.0` à `2.0`, défaut `1.0`) : `< 1.0` adoucit / `> 1.0` renforce les couleurs.

## Corrections automatiques
Appliquées séquentiellement en fin de traitement (`contrast_auto` → `level_auto` → `color_auto`) avec un écrêtage par défaut de `0,5 %` sur les ombres et les tons clairs :
- **level_auto** (`False` / `True`, défaut `False`) : Étire indépendamment chaque couche R, V et B pour maximiser la plage tonale par canal.
- **contrast_auto** (`False` / `True`, défaut `False`) : Étire uniformément le contraste global sur l'histogramme RVB composite tout en préservant les teintes d'origine.
- **color_auto** (`False` / `True`, défaut `False`) : Neutralise les dominantes de couleur en alignant les cibles sombres/claires et en ramenant les tons moyens vers un gris neutre.
