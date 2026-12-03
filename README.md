# akshayxcode.com

Personal site of Akshay Patel. Built with [Astro](https://astro.build), no client-side JavaScript, deployed on Vercel.

```sh
npm ci
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

## Where things live

| Path | What |
|---|---|
| `src/content/projects/*.md` | Project write-ups. Frontmatter sets the title, summary, headline result, stack, repo link, order, and `featured` (shown on the home page). |
| `src/content/writing/*.md` | Posts. `draft: true` hides a post; the Writing link appears once at least one post is published. |
| `src/data/profile.ts` | Contact details, experience, education, skills, and the "Smaller things" list. |
| `public/resume.pdf` | Optional. When present, the Résumé page and footer link to it. |
| `public/images/` | Figures used in write-ups. |
