# Image Metrics (ADN)

**Identifiant du node:** `ADN_Image_Analysis_Node` 
**Catégorie:** `ADN/Image analysis

## Présentation
**Image Metrics (ADN)** (`ADN_Image_Analysis_Node`) extrait les statistiques objectives radiométriques, tonales, colorimétriques, de netteté et de saturation d'une image source. Il génère ces mesures sous forme de chaîne JSON structurée (`metrics_out`) destinée à **Image Correction Calculator (ADN)** (`ADN_Image_Optimization_Node`), accompagnée d'un prompt pré-formaté (`ollama_user_prompt`) conçu pour guider un modèle Vision-Langage (VLM) dans le diagnostic visuel de la scène et de ses dégradations.

---

## Entrées et Sorties

| Direction | Nom du port | Type | Description |
| :--- | :--- | :--- | :--- |
| **Entrée requise** | `image` | `IMAGE` | Tenseur image RVB source (`[B, H, W, C]`, float32 normalisé entre `[0.0, 1.0]`). Seule la première image du lot (`image[0]`) est analysée. |
| **Sortie** | `metrics_out` | `STRING` | Chaîne JSON contenant l'objet `raw_stats` regroupant les 9 métriques radiométriques mesurées. |
| **Sortie** | `ollama_user_prompt` | `STRING` | Prompt textuel structuré en 3 étapes intégrant les valeurs mesurées pour guider un VLM (ex. Ollama) afin qu'il produise un diagnostic JSON. |

---

## Réglages des paramètres et Métriques extraites

### Paramètres d'entrée du nœud
* **`image`** (`IMAGE`, requis) :
  * Ce nœud ne nécessite aucun réglage manuel ; il suffit de relier directement une sortie `IMAGE` à cette entrée.

### Métriques JSON extraites (`metrics_out` ? `raw_stats`)
* **`mean_luma`** (`float`) : Luminance moyenne perçue selon la norme Rec. 709 (`0,2126 R + 0,7152 V + 0,0722 B`, cible idéale des tons moyens autour de `0,48`).
* **`std_luma`** (`float`) : Écart-type de la luminance mesurant le contraste tonal global (une valeur `< 0,16` signale une image plate ou délavée).
* **`p01`** (`float`) : Plancher de luminance au 1er centile permettant de détecter un voile atmosphérique ou des noirs délavés (un voile est détecté si `> 0,04`).
* **`p99`** (`float`) : Plafond de luminance au 99e centile permettant d'évaluer l'écrêtage des hautes lumières ou la compression des blancs.
* **`r_mean`, `g_mean`, `b_mean`** (`float`) : Moyennes individuelles des canaux Rouge, Vert et Bleu utilisées pour calculer les dérives chromatiques par rapport à `mean_luma`.
* **`lap_std`** (`float`) : Écart-type d'un filtre laplacien 2D servant à estimer le grain argentique, le bruit haute fréquence ou la netteté.
* **`mean_sat`** (`float`) : Saturation HSV moyenne calculée sur l'ensemble des pixels de l'image.
