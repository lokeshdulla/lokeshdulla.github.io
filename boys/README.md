# Boys' weight and height for age (0–5 years)

Static site (HTML, CSS, vanilla JS). No backend, no build step.
Two tabs: **Weight-for-age** and **Height-for-age**, both against the WHO Child Growth Standards for boys.

## Files
- `index.html` – page structure and tabs
- `style.css` – responsive, light/dark styling
- `script.js` – WHO data, Z-score maths, chart, form logic

## Deploy to GitHub Pages
1. Create a new public repository on GitHub (e.g. `growth-tracker`).
2. Upload `index.html`, `style.css`, `script.js` and this README to the repository root.
   - Web: **Add file → Upload files**, then **Commit changes**.
   - Or from a terminal:
     ```
     git init
     git add .
     git commit -m "Initial commit"
     git branch -M main
     git remote add origin https://github.com/<your-username>/growth-tracker.git
     git push -u origin main
     ```
3. Open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to *Deploy from a branch*, pick branch `main`, folder `/ (root)`, and **Save**.
5. After a minute or two the site is live at `https://<your-username>.github.io/growth-tracker/`.

To test locally, open `index.html` in a browser.

## How it works
Age comes from the date of birth to the measurement date (default today). The WHO L, M, S values for that age are interpolated and
`Z = ((value / M)^L − 1) / (L × S)`. For weight, WHO's adjustment beyond ±3 SD is applied. Percentiles come from the normal distribution.

**Weight cut-offs:** below −3 severely underweight, −3 to −2 underweight, −2 to +2 normal, above +2 above the normal range.
**Height cut-offs:** below −3 severely stunted, −3 to −2 stunted, −2 to +3 normal, above +3 very tall.

**Length vs height:** WHO measures babies under 2 years lying down (length) and older children standing (height); standing reads about 0.7 cm less.
The "How was it measured?" option converts your entry to the convention the table uses.

## Data sources
- Height: WHO length-for-age boys 0–24 months and height-for-age boys 24–60 months (published L, M, S tables).
- Weight: WHO weight-for-age boys 0–60 months. Months 0–43 are the standard L, M, S values; months 44–60 were fitted to WHO's published −3 to +3 SD table and agree with it to within its 0.1 kg rounding.

## Disclaimer
A screening aid, not medical advice.
