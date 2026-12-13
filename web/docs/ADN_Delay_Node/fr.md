# Delay (ADN)

**Identifiant du node :** `ADN_Delay_Node`  
**Catégorie :** `ADN/Utils`

## Présentation
Node utilitaire universel (pass-through) qui met en pause l'exécution du workflow pendant une durée configurable (`0` à `99` secondes) avant de transmettre les données d'entrée sans les modifier. Il est particulièrement utile pour respecter les limites de fréquence d'API externes (comme les requêtes OpenStreetMap/Nominatim) ou pour cadencer des workflows par lots (batch).

## Entrées (Inputs)

### Obligatoires

| Paramètre | Type | Défaut | Plage | Description |
| :--- | :--- | :--- | :--- | :--- |
| `any_input` | `*` (Tout type) | — | — | N'importe quel type de donnée (`IMAGE`, `STRING`, `LATENT`, `INT`, etc.) à retenir puis transmettre après le délai. |
| `delay_seconds` | `FLOAT` | `1.0` | `0.0` – `99.0` | Durée de la pause en secondes (pas : `0.1` s). |

## Sorties (Outputs)

| Sortie | Type | Description |
| :--- | :--- | :--- |
| `any_output` | `*` (Tout type) | Les données d'entrée exactes renvoyées sans modification une fois le délai écoulé. |

## Fonctionnement et caractéristiques
* **Pass-through universel :** Se connecte à n'importe quel type de prise (socket) sans altérer les données.
* **Annulation réactive (Cancel) :** Vérifie l'indicateur d'interruption de ComfyUI toutes les `0,1` secondes afin qu'un clic sur **Cancel** interrompe immédiatement l'attente sans bloquer la file d'exécution.
* **Exécution systématique :** Utilise `IS_CHANGED` pour garantir que la pause est bien appliquée à chaque exécution du workflow.
