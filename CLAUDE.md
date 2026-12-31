# Instructions — repo claude-skills

Ce repo est le contenu de `~/.claude/skills`, synchronisé entre plusieurs machines.

## Ce repo est PUBLIC

`Mheaus/claude-skills` est un dépôt public. Tout commit est visible de tous, et
l'historique git conserve ce qui y passe même après suppression du fichier.

**Avant tout commit ici, vérifie que rien de ce qui suit n'apparaît dans un fichier
suivi par git :**

- raison sociale, SIREN, SIRET, numéro de TVA, adresse
- IBAN, BIC, identifiant de compte bancaire, UUID de ressource
- email ou numéro de téléphone d'une personne, nom d'une personne
- nom d'un client, d'un fournisseur, d'un cabinet ou d'un prestataire
- montant réel, référence de facture, taux ou pratique fiscale ou comptable
- clé d'API, token, secret (même expiré)

Audit du contenu indexé :

```sh
git diff --cached | grep -inE \
  'FR[0-9]{2} ?[0-9]{4}|[0-9a-f]{8}-[0-9a-f]{4}-|[A-Za-z0-9._%+-]+@|\b[0-9]{9,}\b'
```

Le hook `.githooks/pre-commit` fait cet audit à chaque commit, et cherche aussi les noms listés dans
`forbidden-names.local.md` (non suivi, à copier à la main sur chaque machine). Il refuse le commit si
cette liste manque. Sur un nouveau clone : `git config core.hooksPath .githooks`. Ajoute à la liste
chaque nouveau client ou projet.

## Skills tiers : repo privé

Les skills dont les droits de diffusion ne sont pas établis (`emil-*`, `ui`, `design` et leur
famille, `animate` et la famille animation) sont ignorés ici. Ils vont dans un second dépôt, privé, qui partage le même dossier :
`bin/private-git` s'utilise comme `git`, et `bin/private-git add-all` indexe ces skills.

## Où vont les données spécifiques

Dans `<skill>/reference.local.md`, ignoré par le motif `*.local.md` du `.gitignore`.

Le `SKILL.md` reste générique :

- il décrit la **règle**, pas le cas particulier qui l'a fait découvrir ;
- quand il a besoin d'une donnée d'entité, il renvoie vers la référence locale au lieu
  de l'inscrire en dur ;
- il indique quoi demander à l'utilisateur si cette référence est absente.

`qonto-export-comptable` sert de modèle pour ce découpage.

Reformule un exemple concret en règle plutôt que de le supprimer. « Un encaissement de
plateforme freelance porte la facture client et la facture de commission » vaut mieux
qu'un nom de plateforme et qu'un nom de client, et se transpose ailleurs.

## Scripts livrés avec un skill

Un skill peut embarquer des scripts dans `<skill>/scripts/`. Ils doivent :

- prendre leur configuration par variables d'environnement ou par un fichier de travail,
  jamais par des constantes écrites dans le code ;
- offrir un mode `DRY=1` quand ils déplacent, renomment ou suppriment des fichiers ;
- refuser de tourner plutôt que de deviner, quand l'état sur le disque ne correspond pas
  à ce qu'ils attendent ;
- être testés avant d'être commités, y compris un second passage pour vérifier
  l'idempotence.

## Tests

- `.githooks/test.sh` : le hook.
- `node --test apply-reviews/tests/*.test.mjs` : `pr-signals.sh` et `pr-watch.sh`, avec un faux `gh`.
- `node --test test-feature/tests/*.test.mjs` : `publish.sh`, avec de faux `gh`, `aws`, `curl` et `security`.
- `node monitor-apply-reviews/evals/run.mjs [dossier]` : les décisions du skill sur huit situations de
  PR. Lance huit agents, donc consomme du quota. À lancer après toute modification de
  `monitor-apply-reviews` ou de `reviewer-availability.md`. Quand le skill se trompe sur une vraie PR,
  ajoute le cas, anonymisé, dans `cases.mjs`.

## Ajouter ou modifier un skill

Un rôle, un point d'entrée : si un skill répond déjà à la demande, ajoute un fichier de référence
qu'il ouvre au besoin. Pour un serveur MCP qui change souvent, décris l'action plutôt que le nom de
l'outil (modèle : `wn/linear.md`).

Mets à jour le tableau du `Sommaire` dans `README.md`. Les commentaires de code suivent
les règles du `CLAUDE.md` global : nécessaires seulement, et en anglais technique
simplifié.
