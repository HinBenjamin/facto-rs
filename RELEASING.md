# Publier une version

`.github/workflows/release.yml` construit les paquets (Linux, macOS, Windows,
x86_64 et ARM), les teste, puis les publie sur PyPI quand un tag `v*` est
poussé. La publication passe par le *trusted publishing* de PyPI : aucun jeton
n'est stocké dans le dépôt.

## Une seule fois : autoriser GitHub à publier sur PyPI

1. Crée un compte sur https://pypi.org/account/register/ et active la 2FA.
2. Va sur https://pypi.org/manage/account/publishing/, section
   « Add a new pending publisher » (onglet GitHub), et remplis :
   - PyPI Project Name : `facto-rs`
   - Owner : `HinBenjamin`
   - Repository name : `facto-rs`
   - Workflow name : `release.yml`
   - Environment name : `pypi`
3. Optionnel : dans GitHub, Settings → Environments → `pypi`, ajoute-toi comme
   « required reviewer » pour valider chaque publication à la main.

## À chaque version

1. Mets à jour `version` dans `Cargo.toml` (c'est la seule source de la
   version : `pyproject.toml` et `facto_rs.__version__` la reprennent).
2. Commite, puis pousse le tag :

   ```bash
   git tag v0.1.0
   git push origin v0.1.0
   ```

3. Suis le workflow « release » dans l'onglet Actions. Une version publiée ne
   peut pas être remplacée : en cas d'erreur, publie la version suivante.

Après la première publication, remplace l'installation depuis GitHub par
`pip install facto-rs` dans le README.

## Tester sans publier

Actions → release → « Run workflow » : construit et teste tous les paquets,
sans rien publier (la publication ne tourne que sur un tag).
