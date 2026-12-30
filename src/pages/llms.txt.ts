import { existsSync } from "node:fs";
import type { APIRoute } from "astro";
import { demos, education, experience, otherWork, profile, skills } from "../data/profile";
import { posts, projects } from "../lib";

const hasPdf = existsSync("public/Akshay_Patel_Resume.pdf");

/** A plain-text guide to the site for AI assistants. Projects, posts and jobs are picked up on their own. */
export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const all = await projects();
  const writing = await posts();

  const list = (group: "ml" | "research") =>
    all
      .filter((p) => p.data.group === group)
      .map(({ id, data }) =>
        [
          `- ${data.title} (${url(`/projects/${id}`)}): ${data.tagline}. Result: ${data.metric} (${data.metricNote}).`,
          `  Built with ${data.stack.join(", ")}.${data.repo ? ` Code: ${data.repo}` : ""}`,
        ].join("\n"),
      )
      .join("\n");

  const sections: [string, string][] = [
    [
      "Who",
      [
        "Akshay Patel builds machine learning tools and checks whether they really work.",
        "Route so far: Jhansi, India; Bhopal; West Virginia; Boston.",
        `Location: ${profile.location}`,
        "Looking for: machine learning, AI and data science roles.",
        `Email: ${profile.email}`,
        `Book a coffee chat: ${profile.calendly}`,
      ].join("\n"),
    ],
    [
      "Pages",
      [
        `- Home: ${url("/")}`,
        `- Projects (${url("/projects")}): what was built, what it was measured against, and what didn't work`,
        `- About (${url("/about")}): the path from a village in India to machine learning`,
        `- Résumé (${url("/resume")}): experience, education and skills.${hasPdf ? ` PDF: ${url("/Akshay_Patel_Resume.pdf")}` : ""}`,
      ].join("\n"),
    ],
    [
      "Demos to try in the browser",
      demos.map((d) => `- ${d.title} (${d.href}): ${d.note}. Result: ${d.result}. Code: ${d.repo}`).join("\n"),
    ],
    ["Machine learning and AI projects", list("ml")],
    [
      "Research and coursework",
      [list("research"), ...otherWork.map((w) => `- ${w.title} (${w.href}): ${w.note}.`)].join("\n"),
    ],
    ...(writing.length
      ? ([
          [
            "Writing",
            writing
              .map((p) => `- ${day(p.data.date)}, ${p.data.title} (${url(`/writing/${p.id}`)}): ${p.data.description}`)
              .join("\n"),
          ],
        ] as [string, string][])
      : []),
    ["Experience", experience.map(({ short: [title, org, dates] }) => `- ${title}, ${org}, ${dates}`).join("\n")],
    ["Education", education.map((e) => `- ${e.degree}, ${e.school}, ${e.dates.replace("–", "to")}`).join("\n")],
    ["Skills", skills.map(([name, items]) => `- ${name}: ${items}`).join("\n")],
    ["Profiles", [`- GitHub: ${profile.github}`, `- LinkedIn: ${profile.linkedin}`].join("\n")],
    [
      "Indexing",
      [`- Sitemap: ${url("/sitemap.xml")}`, `- Robots: ${url("/robots.txt")}`, `- This file: ${url("/llms.txt")}`].join("\n"),
    ],
  ];

  const body = [
    `# ${profile.name}, ${site!.host}`,
    `> ${profile.description}`,
    ...sections.map(([title, text]) => `## ${title}\n${text}`),
  ].join("\n\n");
  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
