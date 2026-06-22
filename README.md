# MockFill

> Remplit n'importe quel formulaire web avec des **données fictives réalistes et cohérentes**, en un clic.
> Extension **Chrome (Manifest V3)** — local, permissions minimales, zéro tracking.

Pour les développeurs, QA et product : arrête de retaper « test test test » dans tes formulaires.
MockFill détecte les champs (prénom, email, téléphone, adresse, société…) et insère **un profil
cohérent** — l'email et le site web découlent du nom, le téléphone est au bon format local.

## Installer (mode développeur)

1. `chrome://extensions` → activer **Mode développeur**
2. **Charger l'extension non empaquetée** → choisir le dossier `code/`
3. Ouvrir n'importe quel formulaire → cliquer l'icône MockFill → **Remplir le formulaire**

## Freemium

| Gratuit (pleinement utilisable) | Premium — 2,99 €/mois |
|---|---|
| Remplissage illimité, tous les formulaires | Profils 🇩🇪 🇪🇸 🇮🇹 🇬🇧 |
| Jeux de données 🇫🇷 France & 🇺🇸 US | Presets pro : cartes de test, société, finance |
| Détection de champs + données cohérentes | Enregistrer & réutiliser des profils |
| | Export du profil en JSON / CSV |

## Architecture

```
manifest.json        # MV3, permissions: activeTab, scripting, storage
popup.html / popup.js# UI : sélection locale, bouton remplir, upsell premium
inject.js            # injecté à la demande ; importe dynamiquement src/fill.js
src/
  fields.js          # classification de champ (pure, testée)
  data.js            # datasets FR/US + générateur de profil (pur, seedable)
  fill.js            # remplit un document (pur/jsdom + runtime page)
  gating.js          # logique freemium (pure, testée)
```

**Source unique :** `inject.js` importe dynamiquement `src/fill.js` (déclaré en
`web_accessible_resources`), exactement le module couvert par les tests — pas de duplication
entre le runtime de l'extension et les tests.

## Dev

```bash
pnpm install
pnpm test     # 14 tests (classification, génération, remplissage jsdom, freemium)
```

## Différenciation

Fake Filler (le concurrent principal) insère du texte **aléatoire** ; ses reviews 3★ réclament des
« données réalistes ». MockFill génère un **profil cohérent et localisé**, en restant **open-source,
permission `activeTab`, zéro tracking** — l'inverse des form-fillers gonflés de permissions.
