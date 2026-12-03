# GESTURE PARTY

A real-time browser webcam hand gesture arcade game powered by React, Tailwind CSS, and MediaPipe Hand Landmarker.

## Deploying to GitHub Pages

This project is pre-configured for **GitHub Pages** (`base: './'` in `vite.config.ts` and an automated GitHub Actions workflow in `.github/workflows/deploy.yml`).

1. **Create a GitHub repository** and push this project to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Gesture Party"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. **Enable GitHub Pages via GitHub Actions**:
   - Open your repository on GitHub and go to **Settings → Pages**.
   - Under **Build and deployment → Source**, select **GitHub Actions**.
3. **Wait for deployment**:
   - The **Deploy Gesture Party to GitHub Pages** workflow runs automatically on every push to `main` (or manually from the **Actions** tab).
   - Once complete, your live HTTPS URL (required by browsers for webcam access) will appear in the workflow summary and under **Settings → Pages**.

## Local Development

```bash
npm install
npm run dev
```
