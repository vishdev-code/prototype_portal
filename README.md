# Denizns candidate portal

A static, no-build web app: plain HTML, CSS and JavaScript with hash routing and
state saved in the browser (`localStorage`). One codebase serves four designs
(themes); the app, its pages, data and features are identical in all of them.

## Run it locally

```bash
python3 -m http.server 5500
# then open http://localhost:5500
```

Any static file server works (nginx, Netlify, S3, GitHub Pages…). There is no build step.

## Pages

| URL | What it is |
| --- | --- |
| `index.html` | Design studio — the four designs side by side with live previews |
| `portal.html` | The portal, **Aurora glass** design (default) |
| `portal.html?theme=iris-lilac` | The portal, **Iris Lilac** design |
| `portal.html?theme=iris-gradient` | The portal, **Iris Gradient** design |
| `portal.html?theme=iris-spectrum` | The portal, **Iris Spectrum** design (Iris + colour-coded palette) |

Routes come after the theme, e.g. `portal.html?theme=iris-lilac#/jobs`.
The **Design** section of the account menu (click your name or avatar) switches design and
keeps the current page.
All designs share the same saved data (`localStorage` key `denizns-portal-v1`).

## Project structure

```
index.html                    design studio (home)
portal.html                   the app shell
assets/
  css/
    base.css                  layout and components (all themes)
    themes/aurora.css         Aurora glass — default look + Home page layout
    themes/iris.css           Iris — base for all Iris variants, scoped to [data-theme^="iris"]
    themes/iris-spectrum.css  Iris Spectrum — secondary palette used for meaning (data-tone)
    motion.css                shared motion: hover, press, icons, scrolling, entrances, page fades
    studio.css                design studio page
  js/
    data.js                   sample data (replace with API calls when the backend exists)
    app.js                    the app: state, routing, views, actions
    theme.js                  reads ?theme= and sets <html data-theme> before first paint
    motion.js                 scroll state for motion.css (header shadow)
    studio.js                 studio previews and the card-to-page opening animation
  img/denizns-logo.png
```

Load order in `portal.html`: `base.css` → `themes/aurora.css` → `themes/iris.css` →
`themes/iris-spectrum.css` →
`motion.css` → `theme.js` (in `<head>`), then `data.js` → `app.js` → `motion.js` at the
end of `<body>`.

The header follows the Iris prototype: logo on the left; notifications and the account
menu on the right. The account menu holds profile links, Visit denizns.co.uk, the design
switcher (`designMenu()` in `app.js`) and Reset demo data.

The footer (`siteFooter()` in `app.js`, styles in the "site footer" block of `aurora.css`) is a
light, compact card on every page: the brand with a short trust and support-hours line, four
link columns (Explore, Tools, Services, Help — Tools and Services are generated from `TOOL_NAV`
and `SERVICE_CATEGORIES`), and a slim bottom bar with the disclaimer, Reset demo data and Back
to top. It uses each theme's own surface and text colours (`--sf-bg`, `--sf-edge`).

## How themes work

- `app.js` renders the same markup for every design. Themes only restyle it.
- `aurora.css` is always loaded: it is the default look and also defines the Home
  page layout (`.kd-*` classes) that the other themes reuse.
- `iris.css` overrides colours, surfaces, type and motion, and every rule is scoped to
  `[data-theme^="iris"]`, so it has no effect on Aurora. The two Iris variants differ
  only in the icon tiles (`[data-theme="iris-lilac"]` vs `[data-theme="iris-gradient"]`).
- Themes own colours only. **All movement lives in `motion.css`**, loaded after the themes,
  so every design moves the same way:
  - hover "bulge" with a spring easing: tiles lift 4px and grow 2.5%, cards lift 3px,
    list rows swell 1.2%, buttons 4%, tabs and chips 5%, save stars 28%;
  - press feedback: buttons, tiles, tabs and menu items squeeze to 97% on click and spring back;
  - icon micro-motion: menu, bell, tile icons, logos, date badges and arrows react on hover;
  - scrolling: Jobs and Events filter bars stay pinned under the header, the job detail panel
    stays pinned below them, and the header gains a shadow once you scroll (`motion.js`);
  - page entrance (`app.js` adds `.page-enter` to `#app` for ~1s per navigation, so it plays
    once per visit, not on every re-render), plus modal, toast and FAQ animations.
  Hover effects only apply on devices with a mouse, and everything is switched off when the
  visitor's device asks for reduced motion.

- **Iris Spectrum** adds meaning through colour. `app.js` puts `data-tone="purple|teal|amber|navy|magenta|lilac"`
  on category items (the `TONE` map: tools, services, job sectors, event types, Home stats and
  quick links); only `iris-spectrum.css` paints them, other themes ignore the attribute. Chips
  keep their semantic classes, which Spectrum maps to the palette: `ok` → teal (done/valid),
  `warn` → amber (due/waiting), `bad`/`accent` → magenta (alert/new), `brand` → purple,
  `event` → navy.

### Adding a theme

1. Create `assets/css/themes/<name>.css` with every rule scoped to `[data-theme="<name>"]`.
2. Link it in `portal.html` after the existing themes.
3. Add `<name>` to `THEMES` in `assets/js/theme.js` (label, browser theme colour and the
   swatch shown in the account menu).
4. Add a card for it in `index.html`.
