# Audio Web Preview (ADN)

**Node ID :** `ADN_Audio_Web_Preview_Node`  
**Catégorie :** `ADN/Media web`

## Aperçu
Le nœud **Audio Web Preview (ADN)** encode les tenseurs `AUDIO` de ComfyUI directement en mémoire vive (RAM) au format `FLAC` sans perte ou `WAV` PCM 16 bits et les diffuse en temps réel via WebSocket vers l'interface externe unifiée **Media Viewer ADN** dans un navigateur web. Il partage la même architecture serveur multi-ports que `Image Web Preview (ADN)` et offre un lecteur audio HTML5 intégré, des badges indiquant la durée, la fréquence d'échantillonnage et le nombre de canaux, l'affichage du nom de fichier ainsi que l'inspection des métadonnées au survol, sans écriture sur le disque.

---

## Paramètres

### Entrées requises
* **`audio`** (`AUDIO`) : Le dictionnaire audio ComfyUI (tenseur `waveform` et `sample_rate`) à encoder en RAM et à diffuser en direct vers le visualiseur média web externe.
* **`port`** (`INT` — par défaut : `8101`, min : `1024`, max : `65535`) : Le port TCP local utilisé par le serveur HTTP/WebSocket (accessible via `http://<ip-serveur>:<port>`). Lorsqu'il est réglé sur le même port que `Image Web Preview (ADN)`, les images et les flux audio s'affichent dans la même session du visualiseur.
* **`format`** (`COMBO` — `"flac"` ou `"wav"`, par défaut : `"flac"`) : Le format d'encodage audio en mémoire (`FLAC` via `soundfile` pour un streaming compact sans perte, avec repli automatique vers le format natif `WAV` PCM 16 bits).
* **`allow_lan`** (`BOOLEAN` — par défaut : `True`) : Autorise l'accès au visualiseur média web depuis d'autres appareils du réseau local (`0.0.0.0`). Lorsqu'il est désactivé (`False`), l'accès est restreint uniquement à la machine locale (`127.0.0.1`).

### Entrées optionnelles
* **`file_name`** (`STRING`, forceInput) : Le nom de fichier (ou une liste de noms de fichiers pour les lots) affiché sous la carte audio en mode **Grille** et dans la barre d'outils en mode **Plein écran**. Reste masqué s'il est vide.
* **`metadata_json`** (`STRING`, forceInput) : Dictionnaire de métadonnées JSON optionnel (ou liste de chaînes JSON) affiché dans une infobulle après 1 seconde de survol en mode **Grille**.

---

## Utilisation rapide
1. Définissez le **`port`** souhaité (par exemple `8101`) et cliquez sur le bouton **Show media in browser** du nœud (ou ouvrez manuellement `http://<ip-serveur>:8101`).
2. Reliez n'importe quelle sortie `AUDIO` de votre workflow à l'entrée **`audio`** (et connectez éventuellement **`file_name`** et **`metadata_json`**).
3. À chaque exécution, le flux audio encodé, les informations de durée/fréquence d'échantillonnage et les métadonnées sont immédiatement envoyés au **Media Viewer ADN** pour une écoute instantanée dans le navigateur.
