# Publier une version

`.github/workflows/release.yml` construit les paquets (Linux, macOS, Windows,
x86_64 et ARM), les teste, puis les publie sur PyPI quand un tag `v*` est
poussé. La publication passe par le *trusted publishing* de PyPI : aucun jeton
n'est stocké dans le dépôt.

## Une seule fois : autoriser GitHub à publier sur PyPI

1. Crée un compte sur https://pypi.org/account/register/ et active la 2FA.
2. Va sur https://pypi.org/manage/account/publishing/, section
   « Add a new pending publisher » (onglet GitHub), et remplis :
   - PyPI Project Name : `facto-rust` (`facto-rs` est refusé, trop proche de `factors`)
   - Owner : `HinBenjamin`
   - Repository name : `facto-rs`
   - Workflow name : `release.yml`
   - Environment name : `pypi`
3. Optionnel : dans GitHub, Settings → Environments → `pypi`, ajoute-toi comme
   « required reviewer » pour valider chaque publication à la main.

## Une seule fois : crates.io

1. Connecte-toi sur https://crates.io avec GitHub et confirme ton adresse e-mail.
2. Crée un jeton sur https://crates.io/settings/tokens (droit `publish-new` et
   `publish-update`), puis donne-le à `cargo login` dans ton terminal.

## À chaque version

1. Mets à jour `version` dans `Cargo.toml` (c'est la seule source de la
   version : `pyproject.toml` et `facto_rs.__version__` la reprennent), sauf pour R :
   reporte-la dans `r/DESCRIPTION`, puis lance `Rscript bootstrap.R` dans `r/` et
   `cargo update -p facto-rs` dans `r/src/rust/`.
2. Commite, puis pousse le tag :

   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

3. Publie la bibliothèque Rust :

   ```bash
   cargo publish
   ```

4. Suis le workflow « release » dans l'onglet Actions. Une version publiée ne
   peut pas être remplacée : en cas d'erreur, publie la version suivante.

## Tester sans publier

Actions → release → « Run workflow » : construit et teste tous les paquets,
sans rien publier (la publication ne tourne que sur un tag).
