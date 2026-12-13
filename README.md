# The Data Pioneer

Independent research and data intelligence on public policy, livelihoods and development in India, by Harsh Vardhan Tyagi.
Live site: https://thedatapioneer.in (GitHub Pages, branch `main`, root folder).

## How the site is organised

| Folder / file | What it is |
|---|---|
| `content/themes.yml` | The six research themes (names, intros, questions, data sources) |
| `content/publications/*.md` | One file per publication. Files starting with `_` are templates and are never published |
| `files/` | PDFs for download (link them as `/files/name.pdf`) |
| `images/` | Charts and cover images (link them as `/images/name.png`) |
| `_build/` | Templates, styles and the build script |
| everything else | The built website (generated, do not edit by hand) |

## Publishing a new piece

1. Copy `content/publications/_template-report.md`, rename it (the file name becomes the web address), and fill in the fields.
2. Set `draft: false` when it is ready.
3. Build the site:

```
pip install jinja2 markdown pyyaml
python3 _build/build.py
```

4. Commit and push. GitHub Pages updates the live site within a minute or two.

Preview with drafts: `python3 _build/build.py --drafts --out /tmp/preview`

## Publication fields

`title`, `date` (YYYY-MM-DD), `type` (report, article, visual, brief), `theme` (governance, livelihoods, tribal-rural, education, health, environment, or empty), `summary`, `findings` (list), `data` (list of name and url), `pdf`, `cover`, `featured`, `draft`.
