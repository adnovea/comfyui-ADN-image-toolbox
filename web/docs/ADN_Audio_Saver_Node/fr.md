# Audio Saver (ADN)

**Node ID :** `ADN_Audio_Saver_Node`  
**Catégorie :** `ADN/Audio io`

## Aperçu

**Audio Saver (ADN)** (`ADN_Audio_Saver_Node`) est un nœud d'exportation audio unifié prenant en charge les formats `WAV`, `FLAC`, `OGG` (Opus/Vorbis) et `MP3` dans les sous-dossiers `output`, `input` et `temp` de ComfyUI. Il intègre un lecteur audio directement dans l'interface, un mode prévisualisation sans écriture sur disque (dry-run), la gestion automatique des conflits de noms de fichiers, l'intégration du workflow/prompt ComfyUI (permettant la restauration par glisser-déposer) ainsi que l'injection de métadonnées JSON standard et personnalisées.

---

## Entrées et sorties (Inputs & Outputs)

| Direction              | Nom du port           | Type      | Description                                                                                                                                          |
|:---------------------- |:--------------------- |:--------- |:---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Entrée requise**     | `audio`               | `AUDIO`   | Dictionnaire audio ComfyUI (tenseur `waveform` et `sample_rate`) à encoder et enregistrer.                                                           |
| **Entrée requise**     | `file_name`           | `STRING`  | Nom de base du fichier de sortie (par défaut : `"audio"` ; toute extension existante est remplacée par `file_type`).                                 |
| **Entrée requise**     | `output_subfolder`    | `COMBO`   | Sous-dossier de destination dans les répertoires `output`, `input` ou `temp` de ComfyUI (par défaut : `"output"`).                                   |
| **Entrée requise**     | `file_prefix`         | `STRING`  | Préfixe optionnel ajouté avant `file_name` (par défaut : `""`).                                                                                      |
| **Entrée requise**     | `file_type`           | `COMBO`   | Conteneur/codec audio de sortie : `wav`, `flac`, `ogg` ou `mp3` (par défaut : `"flac"`).                                                             |
| **Entrée requise**     | `compression_quality` | `INT`     | Niveau de qualité de compression de `1` à `10` (par défaut : `8`), converti en `64–320 kbps` pour OGG et MP3.                                        |
| **Entrée requise**     | `enable_save`         | `BOOLEAN` | Active l'enregistrement sur disque (`True`) ou le mode prévisualisation seule (`False`) (par défaut : `True`).                                       |
| **Entrée requise**     | `save_workflow`       | `BOOLEAN` | Intègre les métadonnées `prompt` et `workflow` de ComfyUI dans le fichier audio lorsqu'il vaut `True` (par défaut : `True`).                         |
| **Entrée optionnelle** | `metadata_json`       | `STRING`  | Chaîne de métadonnées JSON dont les clés sont mappées vers des tags audio standard (`title`, `artist`, `date`, `country`, `genre`) et personnalisés. |
| **Sortie**             | `file_path`           | `STRING`  | Chemin complet du fichier enregistré (ou du premier fichier d'un lot), préfixé par `[NOT SAVED] ` lorsque `enable_save` vaut `False`.                |

---

## Paramètres

* **`file_name` & `file_prefix`** (Chaîne de caractères) :
  * Combinés sous la forme `{file_prefix}{file_name}.{file_type}`. Les sorties par lots ajoutent `_0`, `_1`, etc., et les fichiers existants sont préservés par l'ajout d'un suffixe incrémental `_[1]`, `_[2]`.
* **`file_type`** (Liste déroulante, par défaut `"flac"`) :
  * **`wav`** : PCM 16 bits non compressé avec ajout d'un bloc RIFF `id3 ` pour les métadonnées et les tags de workflow.
  * **`flac`** : Encodage FLAC natif sans perte via PyAV avec commentaires Vorbis.
  * **`ogg`** : Encodé via PyAV `libopus` (rééchantillonnage à 48 kHz si nécessaire) avec repli sur `vorbis` natif.
  * **`mp3`** : Encodé via `soundfile` avec injection de tags ID3v2.3, avec repli automatique sur `FFmpeg` (`libmp3lame`) si nécessaire.
* **`compression_quality`** (Entier `1–10`, par défaut `8`) :
  * Fait varier linéairement le débit binaire de `64 kbps` (qualité `1`) à `320 kbps` (qualité `10`) pour les formats avec perte (`ogg` et `mp3`).
* **`enable_save`** (Booléen, par défaut `True`) :
  * **`True` (`ACTIVE`)** : Écrit le ou les fichiers audio finaux dans `output_subfolder` et les affiche dans le lecteur intégré.
  * **`False` (`INACTIVE`)** : Fonctionne en mode simulation (dry-run) — génère des fichiers d'aperçu temporaires `.flac` dans `ComfyUI/temp` pour l'écoute sans écrire dans le dossier cible.
* **`save_workflow`** (Booléen, par défaut `True`) :
  * Intègre les tags sérialisés `prompt` et `workflow` de ComfyUI dans le conteneur audio (sauf si ComfyUI est lancé avec l'option `--disable-metadata`).
