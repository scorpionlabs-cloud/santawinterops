# Santa's Winter Ops 🎄
A lightweight Christmas browser game with **two modes** in a single HTML5 Canvas app:

- **Sleigh Run** (endless runner): collect gifts, avoid obstacles, grab power-ups.
- **Snowball Defense** (shooter): aim + throw snowballs, protect 3 houses from waves.

## Run locally
Any static file server works.

### Option A: Python
```bash
cd santas-winter-ops
python -m http.server 8080
```
Open: http://localhost:8080

### Option B: Node
```bash
npx serve .
```

## Controls
### Sleigh Run
- Desktop: Arrow keys / WASD, **Space** to boost
- Mobile: swipe/drag to steer, tap to boost

### Snowball Defense
- Desktop: aim with mouse, release click to throw, **Space** for special
- Mobile: drag to aim, release to throw, double-tap for special

## Notes
- Sounds are generated via WebAudio (no assets needed).
- Saves best scores, candies, and cosmetics in `localStorage`.

## Kubernetes (Helm)
A Helm chart is included at: `chart/santas-winter-ops`

### 1) Build & push image
```bash
docker build -t ghcr.io/your-org/santas-winter-ops:1.0.0 .
docker push ghcr.io/your-org/santas-winter-ops:1.0.0
```

### 2) Install with Helm
```bash
helm install santas-winter-ops ./chart/santas-winter-ops \
  --set image.repository=ghcr.io/your-org/santas-winter-ops \
  --set image.tag=1.0.0
```

### 3) (Optional) Ingress
```bash
helm upgrade --install santas-winter-ops ./chart/santas-winter-ops \
  --set image.repository=ghcr.io/your-org/santas-winter-ops \
  --set image.tag=1.0.0 \
  --set ingress.enabled=true \
  --set ingress.hosts[0].host=santas-winter-ops.example.com \
  --set ingress.className=nginx
```

## GitHub Pages (one-click deploy)
This repo is **GitHub Pages ready** (no build step).

### Option A: GitHub Actions (recommended)
1. Push to a GitHub repo on the `main` branch.
2. In GitHub: **Settings → Pages**
   - Source: **GitHub Actions**
3. Push any commit to `main` — the workflow deploys automatically.

### Option B: Manual Pages (no Actions)
1. In GitHub: **Settings → Pages**
2. Source: **Deploy from a branch**
3. Branch: `main` / Folder: `/ (root)`

> Notes:
> - `404.html` is included so refresh/deep-links work.
> - `.nojekyll` prevents GitHub Pages from altering folders like `src/`.

Hello
