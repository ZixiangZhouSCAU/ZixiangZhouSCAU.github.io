
<h1 align="center">
AcadHomepage
</h1>

<div align="center">

[![](https://img.shields.io/github/stars/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/forks/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/issues/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io)
[![](https://img.shields.io/github/license/RayeRen/acad-homepage.github.io)](https://github.com/RayeRen/acad-homepage.github.io/blob/main/LICENSE)  | [English README](./docs/README-en.md)

</div>

<p align="center">A modern, responsive personal academic homepage.</p>

<p align="center">
    <br>
    <img src="docs/screenshot.png" width="100%"/>
    <br>
</p>

Some examples:
- [Demo Page](https://rayeren.github.io/acad-homepage.github.io/)
- [Author Homepage](https://rayeren.github.io/)

## Key Features
- **Automatic Google Scholar citation updates** via crawler + GitHub Actions.
- **Google Analytics support** with simple configuration.
- **Responsive layout** across different screen sizes.
- **Clean and minimal design** suitable for academic websites.
- **SEO-friendly setup** for better indexing and discoverability.

## Quick Start

1. Fork this repository to `USERNAME/USERNAME.github.io`.
2. Configure Google Scholar crawler secrets:
   1. Get your Scholar ID from `https://scholar.google.com/citations?user=SCHOLAR_ID`.
   2. Add `GOOGLE_SCHOLAR_ID` in `Settings -> Secrets -> Actions`.
   3. Enable workflows in the Actions tab.
3. Generate favicons with [favicon-generator](https://redketchup.io/favicon-generator) and place them under `images/`.
4. Edit `_config.yml`:
   1. `title`
   2. `description`
   3. `repository`
   4. `google_analytics_id` (optional)
   5. SEO verification keys (optional)
   6. `author` profile fields
5. Put your content in `_pages/about.md`.
6. The site will be published at `https://USERNAME.github.io`.

## Local Development

1. Clone the repository.
2. Install Jekyll requirements (`Ruby`, `RubyGems`, `GCC`, `Make`) following the [official guide](https://jekyllrb.com/docs/installation/#requirements).
3. Run `bash run_server.sh` (or `run_server.bat` on Windows).
4. Open [http://127.0.0.1:4000](http://127.0.0.1:4000).
5. Commit and push changes to deploy.

## Acknowledges

- AcadHomepage incorporates Font Awesome, distributed under SIL OFL 1.1 and MIT License.
- AcadHomepage is influenced by [mmistakes/minimal-mistakes](https://github.com/mmistakes/minimal-mistakes), distributed under MIT License.
- AcadHomepage is influenced by [academicpages/academicpages.github.io](https://github.com/academicpages/academicpages.github.io), distributed under MIT License.
