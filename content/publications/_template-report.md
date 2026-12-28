---
# TEMPLATE ONLY. Files whose names start with "_" are never published.
# Copy this file, rename it (e.g. who-lends-to-small-businesses.md) and fill it in.
title: "Who lends to India's small businesses?"
date: 2026-12-20
type: report            # report | article | visual | brief
theme: livelihoods      # governance | livelihoods | tribal-rural | education | health | environment
summary: "A one- or two-sentence summary that appears on cards and at the top of the page."
author: "Harsh Vardhan Tyagi"
featured: false         # true = shown as Featured research on the home page
findings:
  - "First key finding, one sentence with its number."
  - "Second key finding."
  - "Third key finding."
data:
  - name: "ASUSE 2023-24, MoSPI"
    url: "https://mospi.gov.in/"
pdf: ""                 # e.g. /files/who-lends-to-small-businesses.pdf
cover: ""               # optional image, e.g. /images/cover.png
pages: 0                # number of pages in the PDF
# Standard article header. Use it for every article that has a PDF.
# Make the cover from page 1 of the PDF:
#   pdftoppm -r 95 -png -f 1 -l 1 -singlefile files/NAME.pdf images/NAME-cover
pub_header:
  cover: "/images/NAME-cover.png"
  cover_w: 786
  cover_h: 1111
  note_url: ""          # optional second download, e.g. a short brief
  note_label: ""
  data: "Survey names and years"
draft: true
---

This is the main text. Write normally, using `##` for section headings.

## Why this matters

Sample paragraph. The layout below shows how a table looks.

| Source of loan | Share of loans (%) |
|---|---|
| Banks | 00 |
| Moneylenders | 00 |
| Family and friends | 00 |

*Source: illustrative layout only.*

## How I did it

- Data: name the survey, round and unit (households, enterprises, persons).
- Tools: PostgreSQL for the unit-level files, Excel for the ratios.
- Steps: filters used, weights applied, how the shares were calculated.

## Limitations

Note anything the reader should be careful about.
