# Portfolio

My engineering portfolio: projects, a skill tree and a dated engineering log.
It's plain HTML, CSS and JavaScript with no build step, hosted on GitHub Pages at https://yamin-osman.github.io/Portfolio/

## Run it locally

The page loads its content from `data/site.json`, so open it through a small web server rather than double-clicking the file:

```
python -m http.server 8000
```

Then go to http://localhost:8000.

## Updating the site

Almost every change is an edit to **`data/site.json`**. Commit and push, and GitHub Pages republishes in about a minute.

| To do this | Edit this in `data/site.json` |
| --- | --- |
| Log progress on a project | Add an entry to the top of `log` (`date` as `YYYY-MM-DD` or `YYYY-MM`, `project` id, one-line `text`) |
| Change the "Right now" lines | `now` |
| Add a project | Add an object to `projects`: `id`, `category` (`solar`, `coursework`, `ewb` or `personal`), `title`, `dates`, `status`, `summary`, `role`, `tags`, `sections` |
| Tick off a RISC-V stage | Set `done: true` on that item in the project's `roadmap` |
| List what I used for a stage | Add `used` to that `roadmap` item: a list of `label` and `url` |
| Add a skill or change a level | `skills` (levels 1–4: Learning, Working, Comfortable, Strong) and list the project ids that used it |
| Add drawings or photos | Put the file in `assets/<project>/` and add it to the project's `gallery` (and `thumb` for the homepage) |
| Edit the intro | `person.about` and `person.status` |
| Add 3D parts | Convert `.stl` files with `tools/stl_to_mesh.py` into `assets/<project>/stl/` and list the `.mesh.json` files in the project's `viewer.parts` |

Then bump `updated`, which shows at the bottom of the page.

### Writing a project up well

Each project page is a short engineering log, not a résumé bullet:

- **Why**: the problem, in a sentence or two.
- **What I did**: concrete, with numbers (bytes, volts, tests passing, grams).
- **Design decisions**: what you chose and what you turned down.
- **What was hard**: the bug that took a day, and how you found it.
- **What I'd change**.

Pictures beat paragraphs: schematics, scope captures, waveforms, test output, CAD drawings.

## Files

```
index.html          page structure
style.css           look and layout
app.js              renders the data, skill tree, project pages, 3D viewer
data/site.json      all the content
assets/             drawings, images, STL files
```
