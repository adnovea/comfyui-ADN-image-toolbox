# Audio Loader (ADN)

**Node ID :** `ADN_Audio_Loader_Node`  
**Catégorie :** `ADN/Audio io`

## Aperçu
**Audio Loader (ADN)** (`ADN_Audio_Loader_Node`) charge un fichier audio unique (`.wav`, `.flac`, `.ogg`, `.mp3`) depuis les sous-dossiers des répertoires `input`, `output` ou `temp` de ComfyUI. Il décode la forme d'onde via `soundfile` (avec repli automatique sur `torchaudio` puis `FFmpeg`), calcule la durée exacte ainsi que la fréquence d'échantillonnage, et extrait les métadonnées intégrées (conteneur ou tags ID3v2) dans une charge utile normalisée `metadata_json`.

---

## Entrées et sorties (Inputs & Outputs)

| Direction | Nom du port | Type | Description |
| :--- | :--- | :--- | :--- |
| **Entrée requise** | `sub_folder` | `COMBO` | Sous-dossier cible dans les répertoires `input`, `output` ou `temp` de ComfyUI (par défaut : `"input"`). |
| **Entrée requise** | `audio_file` | `COMBO` | Fichier audio à charger (prend en charge l'import direct depuis l'interface et le listage dynamique du sous-dossier). |
| **Sortie** | `audio` | `AUDIO` | Dictionnaire audio ComfyUI contenant le tenseur float32 `waveform` `[1, C, T]` et `sample_rate`. |
| **Sortie** | `metadata_json` | `STRING` | Tags de métadonnées extraits et normalisés selon le schéma JSON ADN (`title`, `author`, `date`, `country`, `style` et clés personnalisées). |
| **Sortie** | `file_name` | `STRING` | Nom de base (extension incluse) du fichier audio chargé. |
| **Sortie** | `duration_sec` | `FLOAT` | Durée de l'audio en secondes, arrondie à 3 décimales. |
| **Sortie** | `sample_rate` | `INT` | Fréquence d'échantillonnage de l'audio en Hz. |

---

## Paramètres

* **`sub_folder`** (Liste déroulante) :
  * Liste tous les sous-répertoires non masqués dans `ComfyUI/input`, `ComfyUI/output` et `ComfyUI/temp`. La sélection d'un dossier filtre dynamiquement les fichiers disponibles via `/adn/list_audio`.
* **`audio_file`** (Liste déroulante / Import) :
  * Sélectionne un fichier `.wav`, `.flac`, `.ogg` ou `.mp3` dans le sous-dossier choisi, ou accepte des fichiers audio importés directement depuis l'interface ComfyUI.

