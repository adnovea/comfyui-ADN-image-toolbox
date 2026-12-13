# Get OSM coordinates (ADN)

**Identifiant du node :** `ADN_OSM_Locator_Node`  
**Catégorie :** `ADN/Image data`

## Présentation
**Get OSM coordinates (ADN)** (`ADN_OSM_Locator_Node`) interroge l'API de géocodage OpenStreetMap Nominatim afin de convertir un monument, une ville ou une adresse en coordonnées GPS décimales (`latitude`, `longitude`), accompagnées de l'adresse complète formatée (`address`) ainsi que des noms normalisés en anglais pour la ville (`city`) et le pays (`country`). Les résultats sont mis en cache en mémoire et injectés directement dans le JSON standardisé `metadata_json`.

---

## Entrées et Sorties

| Direction | Nom du port | Type | Description |
| :--- | :--- | :--- | :--- |
| **Entrée requise** | `city_or_address` | `STRING` | Nom de lieu, monument, ville ou adresse complète à géolocaliser (ex. `"Oranjestad, Aruba"`). |
| **Entrée requise** | `overwrite_location` | `BOOLEAN` | Remplace les champs `address`, `city` et `country` existants dans `metadata_json` lorsque activé (`True`, défaut : `True`). |
| **Entrée requise** | `user_agent` | `STRING` | En-tête HTTP `User-Agent` descriptif exigé par la politique d'utilisation d'OpenStreetMap Nominatim. |
| **Entrée optionnelle** | `metadata_json` | `STRING` | Chaîne JSON de métadonnées existante à enrichir avec les coordonnées GPS et le lieu trouvés. |
| **Sortie** | `metadata_json` | `STRING` | Chaîne JSON mise à jour contenant `latitude`, `longitude`, `address`, `city` et `country`. |
| **Sortie** | `address` | `STRING` | Adresse postale ou géographique complète formatée (`display_name` ou repli structuré rue, code postal, ville et pays). |
| **Sortie** | `city` | `STRING` | Nom de la localité trouvée (`city`, `town`, `village`, `municipality` ou `county`). |
| **Sortie** | `country` | `STRING` | Nom du pays trouvé (en anglais). |
| **Sortie** | `latitude` | `STRING` | Latitude arrondie à 6 décimales (chaîne vide en cas d'échec). |
| **Sortie** | `longitude` | `STRING` | Longitude arrondie à 6 décimales (chaîne vide en cas d'échec). |

---

## Réglages des paramètres

* **`city_or_address`** (Chaîne de texte) :
  * Requête envoyée à Nominatim (`format=jsonv2`, `addressdetails=1`, `limit=1`, `Accept-Language: en`). Les requêtes identiques sont conservées en cache mémoire pendant la session ComfyUI afin d'éviter les appels réseau répétitifs.
* **`overwrite_location`** (Booléen, défaut `True`) :
  * **`True`** : Écrase systématiquement `address`, `city` et `country` dans `metadata_json` avec les valeurs résolues.
  * **`False`** : Ne renseigne `address`, `city` et `country` que s'ils sont absents ou vides dans le `metadata_json` entrant (les coordonnées GPS sont toujours mises à jour).
* **`user_agent`** (Chaîne de texte, défaut `"ComfyUI/1.2 (EXIF Geotagging Node)"`) :
  * Identifiant envoyé dans l'en-tête de la requête HTTP. Personnalisez ce champ avec un nom d'application unique ou une adresse de contact si Nominatim limite ou bloque les agents génériques.
