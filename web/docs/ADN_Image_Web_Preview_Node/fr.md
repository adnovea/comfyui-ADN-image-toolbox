# Aperçu Image Web (ADN)

**Identifiant du node :** `ADN_Image_Web_Preview_Node`
**Catégorie :** `ADN/Image web`

## Fonction

Le nœud **Aperçu Image Web (ADN)** démarre un serveur HTTP et WebSocket local intégré à ComfyUI afin de diffuser les images générées en temps réel vers un navigateur web externe (sur un second écran, une tablette ou un autre poste du réseau local). Il permet une visualisation fluide sans surcharger l'interface de ComfyUI, avec prise en charge de l'affichage en grille ou en plein écran, du zoom interactif et de l'affichage du nom des fichiers.

---

## Paramètres

### Entrées obligatoires (`required`)

* **`images`** (`IMAGE`) : Le lot d'images (tensor) à encoder en JPEG et à diffuser en direct vers la visionneuse web.
* **`port`** (`INT` — défaut : `8101`, min : `1024`, max : `65535`) : Le port TCP local sur lequel le serveur HTTP/WebSocket écoute les connexions du navigateur (accessible via `http://<ip-serveur>:<port>`).
* **`qualite_jpeg`** (`INT` — défaut : `90`, min : `10`, max : `100`) : Le taux de compression JPEG appliqué aux images avant l'envoi sur le réseau. Une valeur élevée privilégie la netteté ; une valeur plus basse accélère l'affichage sur le réseau.
* **`allow_lan`** (`BOOLEAN` — défaut : `True`) : Autorise l'accès à la visionneuse web depuis d'autres appareils du réseau local (`0.0.0.0`). Lorsqu'il est désactivé (`False`), l'accès est restreint uniquement à la machine locale (`127.0.0.1`).

### Entrées facultatives (`optional`)

* **`nom_fichier`** (`STRING` — défaut : `""`) : Le nom de fichier (avec ou sans extension) à afficher sous la miniature en mode **Grille** et à droite de l'indicateur de zoom en mode **Plein écran**. Si ce champ est vide, aucun nom n'est affiché.

---

## Fonctionnement rapide

1. Définissez le **`port`** souhaité (ex. `8101`) et ouvrez l'URL correspondante dans votre navigateur.
2. Connectez la sortie `IMAGE` de votre workflow à l'entrée **`images`** du nœud.
3. À chaque exécution, l'image et son **`nom_fichier`** sont instantanément poussés vers la page web via WebSocket.
