# Ulysseus brand essentials for H5P content

A condensed version of the **Ulysseus** design system (Ulysseus Brand Guidelines v9.0),
limited to what matters when you create H5P activities. The full design system, with logos,
icons, slide templates and partner line-ups, is published to the Ulysseus team as the
"Ulysseus" Design System artifact. `tokens.json` beside this file is its complete token set.

## Name and voice

- Write **Ulysseus** (one *s* after the *y*). The first time, write "Ulysseus European
  University" in full, then "Ulysseus".
- Voice: warm and purposeful, first-person plural ("we"). Address learners as *you*.
- **British English** in English content: *colour*, *organisation*, *summarise*, *programme*
  (but a computer *program*).
- Headings in sentence case. Capitals only for short labels.
- **No emoji** in official material, including feedback texts.
- Hashtag `#UlysseusEU`; website `www.ulysseus.eu`.

## Colour

| Token | Hex | Use |
| --- | --- | --- |
| `ulysseus-dark-blue` | `#312a63` | Primary, dominant (about 50%). Text on white (12.8:1). |
| `ulysseus-coral` | `#e55a5a` | Primary accent (about 25%): rules, underlines, arrows, large headings. **Never body text** (3.5:1). |
| `coal-60` | `#6a686a` | Muted text: captions, metadata (5.5:1). |
| `coal-20` | `#c7c5c6` | Hairlines and table rules. |
| `white` | `#ffffff` | Default ground. Text on a Dark Blue block is always white. |
| `tangerine` | `#d98918` | Secondary: charts and fills only. Never text. |
| `yellow-honey` | `#e3b037` | Secondary: fills only, with Dark Blue text on it. |
| `fuchsia-rose` | `#da1884` | Secondary: charts. |
| `purple-wine` | `#66276a` | Secondary: charts; also usable as text (10.2:1). |
| `turquoise` | `#3dbab3` | Secondary: fills only. Never text. |
| `coal` | `#2a2c2e` | Near-black for charts and print. |

Pale panel grounds: `tangerine-20` `#faead5`, `turquoise-20` `#dfeeef`,
`purple-wine-20` `#ddd0df`, `fuchsia-rose-20` `#f4deeb`, `yellow-honey-20` `#fdf0dc`.

Rules:

- Solid colours only, **no gradients**. Avoid pairs of similar luminance.
- Secondary colours never dominate. Use one hue and its 60/40/20 subtones for charts.
- In charts, label values directly; do not rely on colour alone.

### Key-goal colours

Tag content by Ulysseus key goal. Quote the goal names verbatim:

| Goal | Colour |
| --- | --- |
| Modernizing European Universities for more innovation and co-creation | `fuchsia-rose` `#da1884` |
| Contributing to the development of our regions and our cities | `ulysseus-coral` `#e55a5a` |
| Reducing the competences gap | `turquoise` `#3dbab3` |
| Towards a more inclusive and engaged society | `tangerine` `#d98918` |
| Promoting mobility in an Europe open to the world | `purple-wine` `#66276a` |

## Typography

- Documents, slides, images and diagrams: **Montserrat**. SemiBold (600) for titles and
  labels, Light (300) for longer text.
- Web pages: Playfair Display for headings, Inter for body text.
- All three are free on Google Fonts.

## Shapes and layout

- Square corners (radius 0). Compose with solid, flush colour blocks.
- Alternate Dark Blue bands (white text) with white sections.
- A short Coral rule (about 160 × 8 px) above a title is the brand's signature accent.

## Logo

- Use the official files from the design system only. Never redraw, recolour, rotate,
  crop, stretch or add effects to the logo or the sail symbol.
- Minimum size: 100 × 40 px on screen.
- Where a logo cannot be used, write the text endorsement in Montserrat SemiBold capitals:
  "MEMBER OF ULYSSEUS EUROPEAN UNIVERSITY" (or "ULYSSEUS EUROPEAN UNIVERSITY").

## Icons and images

- Use only the Ulysseus icon set (454 line icons, from the design system), in Dark Blue,
  white on Dark Blue, or occasionally Coral. No emoji as icons.
- Photos: real people and places of the alliance. A colour overlay only in multiply mode.

## In H5P activities

- Any colour field (`baseColor` in Interactive Book, colours in Game Map, Branching
  Scenario, Course Presentation…) is `#312a63`.
- Covers and diagrams: a Dark Blue block, a Coral rule above the title, white Montserrat
  text, square boxes with Dark Blue outlines, Coral arrows. Export as PNG (H5P images take
  PNG, JPG or GIF).
- Feedback texts: encouraging, specific, no emoji, British English in English.
- Metadata: author **Ulysseus**, licence **CC BY 4.0**, unless the teacher says otherwise.
