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
| Choose the three big projects on the homepage | `featured`: a list of project ids |
| Change a project's short bullets | `quick` on that project: a list of lines, the homepage shows the first three |
| Add a project | Add an object to `projects`: `id`, `category` (`solar`, `coursework`, `ewb` or `personal`), `title`, `dates`, `status`, `summary`, `role`, `tags`, `sections` |
| Tick off a RISC-V stage | Set `done: true` on that item in the project's `roadmap` |
| List what I used for a stage | Add `used` to that `roadmap` item: a list of `label` and `url` |
| Add a skill | `skills`: `name`, `note` and the list of project ids that used it |
| Add drawings, photos or videos | Put the file in `assets/<project>/` and add it to a section's `figs` (`src` or `video` + `poster`, and `caption`). `thumb` is the picture on the project's card |
| Edit the intro | `person.about` and `person.status` |
| Add 3D parts | Convert `.stl` files with `tools/stl_to_mesh.py` into `assets/<project>/stl/` and list the `.mesh.json` files in the project's `viewer.parts` |

Then bump `updated`, which shows at the bottom of the page.

### Writing a project up well

Write it like I'm explaining the project to someone who's never heard of it. What it is, why I made it, how it works, what went wrong and what I'd change. Keep the real numbers in and don't make it sound fancy.

Each entry in `sections` has a heading `h` and any of `p` (text, or a list of paragraphs), `list` (bullets), `steps` (numbered) and `figs` (pictures or videos).

## Files

```
index.html          page structure
style.css           look and layout
app.js              renders the data, skill tree, project pages, 3D viewer
data/site.json      all the content
assets/             drawings, images, STL files
```
