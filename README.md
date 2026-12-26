# Muthaher, A.M.M — Academic Portfolio

Personal academic lecturer portfolio for **Andi Muflih Marsuq Muthaher, S.T., M.Eng.** (Diponegoro University), built with **Astro 5**, **Tailwind CSS v4**, and static Git/Markdown content for free hosting on **GitHub Pages**.

## Sections

- **Bio (`/`)** — Academic profile, research interests, education, appointments, and highlights (also redirects legacy `/bio` → `/`).
- **Publications (`/publications`)** — Searchable & filterable catalog with APA/BibTeX copy buttons, citation metrics, and detail pages.
- **Courses (`/courses`)** — Public, link-only course directory pointing to OneDrive, Google Drive, YouTube, PDFs, or LMS folders.
- **Opinions (`/opinions`)** — Long-form Markdown essays with tag filter and RSS feed (`/opinions/rss.xml`).
- **Appointment (`/appointment`)** — Office hours, advising checklist, and direct **Google Calendar Appointment Schedule** link (plus optional inline embed).
- **Academic CV (`/cv`)** — Print-ready A4 CV auto-generated from your profile, publications, and active courses.

## Daily Content Workflows

### 1. Edit profile, links, portrait, CV PDF, or office hours
Edit `src/data/profile.ts`.
- To add a portrait: place `portrait.jpg` inside `public/images/` and set `portraitUrl: '/images/portrait.jpg'`.
- To attach a static PDF CV: place `cv.pdf` inside `public/files/` and set `cvPdfUrl: '/files/cv.pdf'`.
- To embed the Google Calendar booking page inline: paste the full `calendar.google.com/calendar/appointments/schedules/...?gv=true` embed URL into `appointment.embedUrl`.

### 2. Sync publications (ORCID + OpenAlex + CrossRef + Google Scholar `.bib`)
```bash
npm run sync:pubs:dry   # preview changes without writing
npm run sync:pubs       # fetch and update src/content/publications/*.json
```
- **Google Scholar note:** Google Scholar has no official public API, so the script does **not** scrape it. Instead, export BibTeX entries from your Google Scholar profile into `src/data/imports/scholar.bib` and run `npm run sync:pubs` to merge and deduplicate them cleanly.
- Manual overrides (`topics`, `featured`, `takeaways`, custom `abstract`/`pdfUrl`) are preserved across future syncs.
- An optional `OPENALEX_API_KEY` secret can be added in GitHub repository secrets if the shared-IP daily quota is ever reached.

### 3. Add or update a course (link-only)
Create or edit a `.md` file inside `src/content/courses/`. Set `status: "active"` to show it under Active Courses and in `/cv`.

### 4. Publish an opinion essay
Create a `.md` file inside `src/content/opinions/` using `draft-template.md` as a reference, and set `draft: false` when ready.

## Local Development

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # TypeScript & Astro schema checks
npm run build    # outputs static site to ./dist
npm run preview  # preview built site locally
```

To test a GitHub Pages **project repository** base path locally:
```bash
# PowerShell
$env:SITE_URL="https://username.github.io"; $env:BASE_PATH="/andimuflih-profile"; npm run build
```

## Deploy to GitHub Pages (Free)

1. Push this repository to GitHub on branch `main`.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. The workflow `.github/workflows/deploy.yml` auto-detects `SITE_URL` and `BASE_PATH` (works for both `username.github.io` and `username.github.io/<repo>/`).
4. Optional: in **Settings → Actions → General**, allow GitHub Actions to create pull requests if you want `.github/workflows/sync-publications.yml` to open monthly publication update PRs.
