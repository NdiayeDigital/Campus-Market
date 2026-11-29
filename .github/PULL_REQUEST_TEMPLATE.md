## Résumé de la modification
- **Type** : `feat` / `fix` / `sec` / `docs` / `refactor`
- **Objectif** :

## Contrôles obligatoires avant merge
- [ ] `npm run check` passe localement sans erreur (`verify:secrets` + `npm test` + `npm run build`).
- [ ] Aucun secret serveur, clé privée ou fichier de sauvegarde n'est inclus (`Zéro Secret en Dur`).
- [ ] Si du SQL est modifié : migration strictement additive et testée sur Staging Docker (`npm run staging:local:reset`).
- [ ] Testé sur smartphone (largeur 360px, cibles tactiles >= 44px, safe areas iOS/Android, clavier virtuel).
