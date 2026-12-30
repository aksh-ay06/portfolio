# akshayxcode.com

Personal site of Akshay Patel. Built with [Astro](https://astro.build), deployed on Vercel. The only client-side JavaScript opens the Calendly booking pop-up.

```sh
npm ci
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

## Where things live

| Path | What |
|---|---|
| `src/content/projects/*.md` | Project write-ups. Frontmatter sets the title, the one-line `tagline` and `metric` used in project lists, summary, stack, repo link, order, `group`, `home` (shown on the home page) and `featured` (shown on the résumé page). |
| `src/content/writing/*.md` | Posts. `draft: true` hides a post; the Writing link appears once at least one post is published. |
| `src/data/profile.ts` | Contact details, experience, education, skills, and the projects without a write-up (`otherWork`) on the Projects page. |
| `public/Akshay_Patel_Resume.pdf` | Optional. When present, the Résumé page links to it. |
| `public/images/` | Figures used in write-ups. |
