# Hockey Strength & Performance Program

A static, single-page website for a strength, calisthenics, and conditioning program with a high-protein meal plan for hockey players. No build step or dependencies are required.

## Files

```
hockey-strength-site/
├── index.html   # The entire site (HTML, CSS, and JavaScript)
└── README.md
```

## Deploy to GitHub Pages

1. **Create a repository** on GitHub, for example `hockey-strength`. Set it to Public, since GitHub Pages on a free account requires a public repo.
2. **Upload the files.** Either drag `index.html` and `README.md` into the repo page on github.com and commit, or run:
   ```bash
   cd hockey-strength-site
   git init
   git add .
   git commit -m "Initial site"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/hockey-strength.git
   git push -u origin main
   ```
3. **Enable Pages.** Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to *Deploy from a branch*, choose branch `main`, and folder `/ (root)`. Click **Save**.
4. **Visit your site** after about a minute at:
   `https://YOUR-USERNAME.github.io/hockey-strength/`

Every push to `main` redeploys the site automatically.

## Custom Domain (optional)

1. In **Settings → Pages → Custom domain**, enter your domain (for example, `training.yourdomain.com`) and save.
2. At your domain registrar, add a CNAME record pointing your subdomain to `YOUR-USERNAME.github.io`.
3. Enable **Enforce HTTPS** once the certificate is issued.

## Editing the Content

All content lives in `index.html`:

- **Workouts:** the tables inside each `<div class="panel">` section.
- **Nutrition targets:** the table in the `#nutrition` section.
- **Game-day meal timing:** the list in the `#hockey-fuel` section.
- **Colors:** the CSS variables at the top of the `<style>` block (`--accent`, `--bg`, and so on).

## Disclaimer

This program is for general fitness information and is not medical advice. Consult a physician before starting any new training or diet plan.
