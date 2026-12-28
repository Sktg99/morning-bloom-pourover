# Morning Bloom — V60 Pour-Over Coffee Guide

A lightweight static two-page specialty pour-over coffee brewing guide with an interactive ratio calculator, live 4-stage pour timer, tasting dial-in guide, and print-ready kitchen cheat sheet.

## Structure

- `index.html` — Main pour-over guide, interactive ratio calculator, live pour timer, equipment overview, and tasting compass.
- `thank-you.html` — Personalized, print-ready V60 brew cheat sheet with multi-cup ratio matrix and Google Tag (`gtag.js`) conversion & GA4 `purchase` event snippets.
- `styles.css` & `app.js` — Zero-build Vanilla CSS & JavaScript.
- `assets/hero-pourover.jpg` & `assets/kit-flatlay.jpg` — Editorial pour-over coffee photography.
- `robots.txt` — Standard crawler directive (`Allow: /`).
- `render.yaml` — Optional Render Static Site Blueprint (`staticPublishPath: .`).

## Local Preview

```bash
python3 -m http.server 8080
# Visit http://localhost:8080
```

## Deploying as a Static Site on Render

1. Connect this repository on [render.com](https://render.com) via **New + → Static Site**.
2. Leave **Build Command** blank and set **Publish Directory** to `.`.
3. Deploy and confirm `/`, `/robots.txt`, and `/thank-you.html` all load cleanly.

## Configuring Google Tag IDs

Replace the three placeholder values in `index.html` and `thank-you.html` (`AW-XXXXXXXXX`, `CONVERSION_LABEL`, and `G-YYYYYYYYYY`):

```bash
ADS_ID="AW-123456789"
CONV_LABEL="YourConversionLabelHere"
GA4_ID="G-ABC123XYZ"

sed -i "s/AW-XXXXXXXXX/${ADS_ID}/g" index.html thank-you.html
sed -i "s/CONVERSION_LABEL/${CONV_LABEL}/g" thank-you.html
sed -i "s/G-YYYYYYYYYY/${GA4_ID}/g" index.html thank-you.html

git add index.html thank-you.html
git commit -m "Configure Google Tag IDs"
git push
```

Once replaced, the setup reminder notice on `/thank-you.html` hides automatically.
