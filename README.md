# Line Follower with Obstacle Avoiding Robot — Individual Project Documentation

**Student:** Shreyas Golesar · **College:** Sanjivani University, Kopargaon · **Subject:** Makerspace

A static, responsive engineering-portfolio website (HTML + CSS + JavaScript + Three.js) documenting my individual
Makerspace project: laser cutting, 3D printing, 3D modelling, assembly, electronics, wiring, programming and testing.

## Folder structure

```
line-follower-robot-website/
├── index.html                 # all 15 sections
├── css/style.css              # dark navy / blue theme, responsive layout, animations
├── js/config.js               # ← EDIT THIS: dimensions, GPIO pins, printed parts, test results, gallery list
├── js/main.js                 # navigation, uploads, gallery, lightbox zoom, tabs, slider
├── js/viewer.js               # Three.js 3D model viewer (GLB / GLTF / OBJ / STL)
├── assets/
│   ├── images/                # real project photographs (+ close-up crops of them)
│   ├── videos/                # project videos
│   ├── models/                # put robot.glb / robot.stl here (SolidWorks export)
│   └── favicon.svg
├── .github/workflows/deploy.yml   # automatic GitHub Pages deployment
└── .nojekyll
```

## Fill in your real data (no invented values)

Open `js/config.js`. Every value that is `null` shows on the site as **“To be added”**.
Replace it with your real value, for example:

```js
{ label: "Overall length", value: "150 mm" },
{ from: "ESP32 GPIO", gpio: "26", to: "L298N IN1", purpose: "Left motor direction A" },
```

## Adding your photos, videos and 3D model permanently

The **Upload** buttons on the website store files only in *your own browser* (IndexedDB) — useful for previewing.
To publish them for every visitor:

1. **Photos** — copy the file into `assets/images/`, then either
   - add it to the `gallery` list in `js/config.js`, and/or
   - replace a placeholder in `index.html`: change
     `<figure class="media-slot" data-slot="print-2"> … </figure>` to
     `<figure class="photo" data-lightbox="assets/images/your-photo.jpg" data-caption="…"><img src="assets/images/your-photo.jpg" alt="…" /></figure>`
2. **Demo video** — copy it to `assets/videos/` and replace the `demo-video` slot with a `<video controls src="assets/videos/your-video.mp4"></video>`.
3. **SolidWorks model** — export and save as `assets/models/robot.glb` (or `robot.stl`). The viewer loads it automatically.
   - *SolidWorks → File → Save As → STL* (one file for the whole assembly: Options → “Save all components of an assembly in a single file”), or
   - *Save As → glTF / GLB* where available (keeps colours). If the model appears lying on its side, use the ⟳ “rotate 90°” button.

## Deploying on GitHub Pages

1. Create a repository (or use your existing one, e.g. `shreyasgolesar2428-rgb-smart-robot-car-documentation`).
2. Upload **the contents** of this folder to the repository root (so `index.html` is at the top level) — including the hidden `.github` folder and `.nojekyll`.
   - Web upload: *Add file → Upload files*, drag everything in, commit.
   - Or with Git:
     ```bash
     git init
     git add .
     git commit -m "Project documentation website"
     git branch -M main
     git remote add origin https://github.com/<username>/<repo>.git
     git push -u origin main
     ```
3. In the repository: **Settings → Pages → Build and deployment → Source: “GitHub Actions”**.
   The included workflow publishes the site on every push to `main`.
   *(Alternative: Source “Deploy from a branch” → `main` / `(root)` — also works, no workflow needed.)*
4. The site will be live at `https://<username>.github.io/<repo>/`.

## Running locally

Double-clicking `index.html` works (the viewer shows the demo model and accepts uploads).
To also test auto-loading of `assets/models/robot.glb`, run a local server in this folder:

```bash
python -m http.server 8000
# open http://localhost:8000
```

## Tech

HTML5 · CSS3 (Grid/Flexbox, animations) · Vanilla JavaScript · [Three.js r160](https://threejs.org) (OrbitControls, GLTF/OBJ/MTL/STL loaders) · [Lucide icons](https://lucide.dev) · Google Fonts (Inter, JetBrains Mono).
Needs an internet connection for the CDN libraries (Three.js, icons, fonts).
