import type { APIRoute } from "astro";
import { posts, projects } from "../lib";

/** Lists every public page. Projects and posts are picked up on their own; add other new pages here. */
export const GET: APIRoute = async ({ site }) => {
  const writing = await posts();
  const paths = [
    "/",
    "/projects",
    ...(await projects()).map((p) => `/projects/${p.id}`),
    "/about",
    "/resume",
    ...(writing.length ? ["/writing", ...writing.map((p) => `/writing/${p.id}`)] : []),
  ];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`).join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
