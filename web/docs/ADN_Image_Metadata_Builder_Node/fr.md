# Metadata Builder (ADN)

**Identifiant du node :** `ADN_Image_Metadata_Builder_Node`  
**Catégorie :** `ADN/Image data`

## Présentation
Node utilitaire générique permettant de créer ou d'enrichir une chaîne de métadonnées au format JSON en ajoutant ou en mettant à jour une paire clé-valeur personnalisée. Plusieurs instances de ce node peuvent être chaînées pour construire un ensemble complet de métadonnées avant l'enregistrement avec **Image Saver (ADN)**.

## Entrées (Inputs)

### Obligatoires

| Paramètre | Type | Description |
| :--- | :--- | :--- |
| `metadata_key` | `STRING` | Le nom de la clé JSON à ajouter ou modifier (ex. : `title`, `date`, `city`, `country`, `latitude`, `longitude`, `description`). |
| `metadata_value` | `STRING` | La valeur texte associée à la clé. Si ce champ est vide, aucune entrée n'est ajoutée ni modifiée. |

### Optionnelles

| Paramètre | Type | Description |
| :--- | :--- | :--- |
| `metadata_json` | `STRING` | Chaîne JSON existante à enrichir (provenant par exemple de **Image Loader (ADN)** ou d'un autre node **Metadata Builder (ADN)**). |

## Sorties (Outputs)

| Sortie | Type | Description |
| :--- | :--- | :--- |
| `metadata_json` | `STRING` | La chaîne JSON mise à jour contenant les paires clé-valeur fusionnées (ou `""` si vide). |

## Fonctionnement et compatibilité
* **Mode transparent (Pass-through) :** Si `metadata_value` (ou `metadata_key`) est vide, le JSON d'entrée `metadata_json` est renvoyé tel quel sans modification.
* **Chaînage :** Reliez la sortie `metadata_json` d'un node à l'entrée `metadata_json` du suivant pour cumuler plusieurs champs.
* **Clés reconnues pour l'intégration EXIF/XMP :** Lorsqu'il est relié à **Image Saver (ADN)**, les clés standard suivantes sont automatiquement converties en balises EXIF, XMP et PNG :
  * `date` (format ISO recommandé, ex. : `2026-12-08T10:30:00`)
  * `title` (titre)
  * `description` (description)
  * `city` (ville)
  * `country` (pays)
  * `latitude` & `longitude` (degrés décimaux au format texte, ex. : `"48.8566"`, `"2.3522"`)
