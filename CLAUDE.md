
# core-ui : bibliothèque de framework embarquée au build

`core-ui` porte tout ce qui se factorise entre les web-apps : le thème, les composants et le code non graphique commun (connexion OpenID Connect…). C'est du code de framework, générique et réutilisable : chaque web-app en prend ce dont elle a besoin, et il doit pouvoir servir dans n'importe quel projet React, hors de la plateforme. Il n'a pas d'image Docker : chaque web-app l'embarque dans son bundle.

```
src/
├─ theme.css          Tailwind v4, variables shadcn/ui, couleurs et polices
├─ primitives/        composants shadcn/ui sur Base UI (button, dialog…)
├─ <Composant>.tsx    composants communs aux interfaces (AppShell, Feedback, PageHeading…)
└─ <capacité>/        code non graphique commun, un dossier par capacité (auth/ : connexion OpenID Connect d'une SPA)
```

## Où mettre le code

| Je veux… | Je l'écris dans… |
|---|---|
| une couleur, une police, un style global | `src/theme.css` |
| un composant shadcn/ui | `npx shadcn add <composant>` à la racine du dépôt |
| un composant présentationnel utilisé par plusieurs web-apps | `src/<Composant>.tsx` |
| un mécanisme non graphique repris par plusieurs web-apps (connexion, client HTTP…) | `src/<capacité>/`, exporté par `package.json` |
| un composant ou un mécanisme utilisé par une seule web-app | son `src/shared/`, pas ici |

## Règles

- Commentaires en anglais, uniquement pour le pourquoi (contrainte, choix non évident, piège) : jamais le quoi ni le comment, que le code dit déjà. Si le code suffit, aucun commentaire.
- Générique : aucune valeur propre à la plateforme ni à une web-app (adresse, nom de client OAuth, route, libellé métier). Ce qui varie est un paramètre, fourni par la web-app (`createOidcAuth({ authority, clientId, homePath })`).
- Aucun appel à une API de la plateforme, aucun routeur imposé : un mécanisme rend des fonctions, la web-app les branche.
- Une web-app importe `core-ui/primitives/<composant>`, `core-ui/<Composant>` ou `core-ui/<capacité>`, et `core-ui/theme.css` dans `main.tsx`.
- Dans les primitives, un import interne reste relatif (`./button`).
