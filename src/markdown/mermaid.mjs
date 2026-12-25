// Renders ```mermaid code blocks to inline SVG at build time, so pages ship no
// Mermaid JavaScript. Colors are CSS variables, set in src/styles/prose.css.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import mermaid from "mermaid";
import { defineMdastPlugin } from "satteri";

// "base" derives its colors from the few variables prose.css sets; the default
// theme adds fixed pastel fills that are unreadable on the dark palette.
mermaid.initialize({ theme: "base" });

const ERROR_ATTR = "data-diagram-error";
const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// A blank line would end the HTML block in Markdown.
const html = (value) => ({ type: "html", value: value.replace(/\n\s*\n/g, "\n") });

/** Markdown plugin factory: called once per document, so ids are unique within a page. */
export function mermaidDiagrams() {
  let count = 0;
  return defineMdastPlugin({
    name: "mermaid-diagrams",
    async code(node) {
      if (node.lang !== "mermaid") return;
      try {
        const { svg, width } = await mermaid.render(`diagram-${++count}`, node.value);
        // accTitle in the diagram source gives the SVG its own accessible name.
        const named = /<svg[^>]* aria-label(ledby)?=/.test(svg)
          ? svg
          : svg.replace("<svg ", '<svg aria-label="Mermaid 图表" ');
        return html(`<figure class="diagram" style="--diagram-w:${width}px">${named}</figure>`);
      } catch (error) {
        // Astro only logs errors thrown here and publishes an empty article, so
        // show the message in the page (dev) and let the check below fail the build.
        const reason = error instanceof Error ? error.message : String(error);
        return html(`<pre ${ERROR_ATTR}>Mermaid: ${escapeHtml(reason)}</pre>`);
      }
    },
  });
}

/**
 * Fails the build if a page contains a diagram that did not render. Reads the
 * built pages, so articles from Astro's content cache are covered too.
 * @returns {import("astro").AstroIntegration}
 */
export function mermaidCheck() {
  return {
    name: "toby-mermaid-check",
    hooks: {
      "astro:build:done": async ({ assets }) => {
        const files = [...assets.values()].flat().filter((url) => url.pathname.endsWith(".html"));
        const failures = [];
        for (const file of files) {
          const page = await readFile(file, "utf8");
          for (const [, reason] of page.matchAll(new RegExp(`<pre ${ERROR_ATTR}[^>]*>([^]*?)</pre>`, "g"))) {
            failures.push(`${fileURLToPath(file)}\n${reason}`);
          }
        }
        if (failures.length) throw new Error(`Invalid Mermaid diagram:\n\n${failures.join("\n\n")}`);
      },
    },
  };
}
