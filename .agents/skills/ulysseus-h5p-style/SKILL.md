---
name: ulysseus-h5p-style
description: Apply the Ulysseus brand (colours, voice, British English, images, metadata) to H5P content built in this project. Use together with h5p-author whenever an H5P activity, its images or diagrams are created or changed here.
license: CC-BY-4.0
---

# Ulysseus style for H5P content

This project belongs to Ulysseus European University. Every H5P activity built here follows
the brand essentials in [brand/ulysseus/BRAND.md](../../../brand/ulysseus/BRAND.md); the
complete token set is [brand/ulysseus/tokens.json](../../../brand/ulysseus/tokens.json).
Read BRAND.md once before you write the source, then build with the `h5p-author` skill as
usual. This skill changes what goes into the source, never how the package is built.

## In the h5p-author source

- `authors`: `[{ "name": "Ulysseus", "role": "Author" }]`, and `"license": "CC BY"`,
  `"licenseVersion": "4.0"`, unless the teacher names another author or licence.
- Any colour field the content type has (`behaviour.baseColor` in H5P.InteractiveBook and
  others; check with `h5p-author schema <Type>`): `#312a63`.
- English text in British English. No emoji anywhere, feedback included.
- Headings in sentence case.

## Images you make for an activity

Covers, diagrams and illustrations you draw (as SVG, then converted to PNG):

- Dark Blue `#312a63` dominant, Coral `#e55a5a` for rules, arrows and step numbers only,
  white or pale subtones (`#faead5`, `#dfeeef`) as grounds. Muted text `#6a686a`.
- Square corners, solid colours, no gradients, no shadows.
- Montserrat: SemiBold 600 for titles, Light 300 or Regular for other text.
- Never draw, imitate or recolour the Ulysseus logo or sail symbol. Where a brand mark is
  wanted, write "ULYSSEUS EUROPEAN UNIVERSITY" in Montserrat SemiBold capitals.
- Write an `alt` text under 255 characters.

`src/course/diagrams.js` in this project is a worked example of the style.

## Where to save

Save finished `.h5p` files into `library/` in this project, so the Docker library lists
them after `docker compose restart`.
