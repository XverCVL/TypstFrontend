# Typst Website — Éditeur Typst collaboratif en ligne

Application web pour écrire des documents [Typst](https://typst.app/) à plusieurs, avec rendu PDF en direct.
On crée des projets, on classe ses projets avec des tags, on y organise des fichiers et on invite des collaborateurs (lecture ou édition).

**Captures d'écran**

![Liste des projets](filesReadme/projets.png)

![Éditeur](filesReadme/editeur.png)

## Fonctionnalités

- **Comptes** : inscription, connexion, déconnexion (session côté serveur).
- **Projets** : création, suppression, liste avec propriétaire et droits.
- **Collaboration** : partage d'un projet avec d'autres utilisateurs, en lecture seule ou en lecture/écriture.
- **Édition en temps réel** : les modifications sont envoyées sous forme de diffs au backend qui diffuse les diff aux autres participants.
- **Arborescence de fichiers** : création, renommage, suppression, import, glisser-déposer, choix du fichier principal (`main`).
- **Éditeur de code** : CodeMirror avec coloration pour Typst, Markdown, JSON, C++, Python et Java.
- **Rendu PDF** : affichage avec pdf.js, mise à jour automatique par le backend, téléchargement.
- **Logs** de compilation en direct.
- **Tags** : création et suppression, association aux projets, filtrage de la liste des projets par tag.

## Stack technique

| Technologie                                                                  | Rôle                                                                                     |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Vue 3](https://vuejs.org/) (`<script setup>`)                               | Framework de l'interface                                                                 |
| [TypeScript](https://www.typescriptlang.org/)                                | Typage du code                                                                           |
| [Vite](https://vite.dev/)                                                    | Serveur de développement, build et proxy vers le backend                                 |
| [Vue Router](https://router.vuejs.org/)                                      | Navigation entre les pages et protection des pages privées                               |
| [Element Plus](https://element-plus.org/)                                    | Composants d'interface (arbres, boutons, panneaux redimensionnables, boîtes de dialogue) |
| [CodeMirror](https://codemirror.net/) (`vue-codemirror`, `codemirror-typst`) | Éditeur de code et coloration syntaxique                                                 |
| [pdf.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`)                   | Affichage du rendu PDF                                                                   |
| [diff](https://github.com/kpdecker/jsdiff)                                   | Calcul et application des diffs de l'édition collaborative                               |


## Prérequis

- Node.js et npm

## Installation et lancement
### Frontend

```bash
npm install
npm run dev       # serveur de développement (http://localhost:5173)
npm run build     # build de production
npm run preview -- --hosts  # prévisualiser le build
```

## Configuration

Le frontend appelle l'API sous `/back/...` (HTTP et WebSocket). Le proxy est défini dans `vite.config.ts` :

```ts
server: {
  proxy: {
    '/back': { target: 'http://localhost:8081', changeOrigin: true, ws: true },
  },
}
```

Pour utiliser un autre port ou une autre machine pour le backend, changez `target`.

## Structure du projet

```
src/
├── api/          appels HTTP vers le backend (un seul point d'entrée : api/index.ts)
├── assets/       styles globaux (styles/main.css)
├── components/
│   ├── project/  liste des projets, détails, tags (ProjectSidebar, ProjectDetails, TagSidebar…)
│   └── workspace/ arborescence, éditeur, rendu PDF, logs (FileTree, FileView, RenderView, LogView…)
├── composables/  logique réutilisable (useProjects, useTree, useProjectWorkspace, useTagList…)
├── router/       routes et garde d'authentification
├── types/        types TypeScript (Project, Tag, TreeNode…)
└── views/        pages (Home, Auth, ProjectList, ProjectWorkspace, NotFound)
```

## Architecture

### Édition collaborative

1. Quand on tape, le client attend un court délai sans frappe (250 ms par défaut, réglable dans l'interface), puis calcule un diff entre le texte connu du serveur et le texte local.
2. Le diff part par WebSocket. Le serveur vérifie que l'utilisateur a le droit d'écrire et le met dans la file de la salle du projet.
3. La salle applique périodiquement les diffs aux fichiers du projet et les diffuse aux autres participants.
4. Chez les autres clients, le diff est appliqué au texte du serveur. Si l'utilisateur a des modifications locales non envoyées, elles sont rejouées par-dessus.

### Rendu et logs

Le client demande régulièrement ou manuellement au serveur, par WebSocket, s'il existe un rendu plus récent que celui qu'il affiche. Si oui, il télécharge le PDF et l'affiche avec pdf.js. Les logs fonctionnent de la même façon.

### Droits d'accès

- Le propriétaire peut supprimer le projet, gérer les accès et changer le fichier principal.
- Un collaborateur en écriture peut modifier les fichiers.
- Un collaborateur en lecture seule peut consulter et voir le rendu.
- Les tags appartiennent à leur créateur : chacun ne voit et ne gère que les siens, même sur un projet partagé.

## Conventions

- **Styles** : l'apparence de l'application (couleur principale `#006fa4`, noir et blanc) est centralisée dans `src/assets/styles/main.css`. Les `<style scoped>` des composants ne contiennent que ce qui leur est propre.
- **Noms de classes globales** : utiliser un préfixe `app-` (par exemple `app-sidebar`) pour éviter les erreurs avec les feuilles de style de bibliothèques. pdf.js définit lui aussi une classe `.sidebar`, qui écrasait la nôtre.

##  Auteurs
Tristan Cottron & Mathéo Rebray
