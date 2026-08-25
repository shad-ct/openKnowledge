import { fetchWithRetry } from "./fetchClient";
import { ProviderWork, KnowledgeProvider } from "./types";

function cleanXmlText(text: string): string {
  return text
    .replace(/<[^>]+>/g, "") // Remove HTML tags
    .replace(/\s+/g, " ") // Clean whitespace
    .trim();
}

function extractAll(regex: RegExp, xml: string): string[] {
  const matches: string[] = [];
  let match;
  // Re-initialize regex index to be safe
  regex.lastIndex = 0;
  while ((match = regex.exec(xml)) !== null) {
    matches.push(match[1]);
  }
  return matches;
}

export class ArxivClient implements KnowledgeProvider {
  name = "arXiv";

  async search(query: string, options: { perPage?: number } = {}): Promise<ProviderWork[]> {
    const limit = options.perPage || 10;
    const url = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&max_results=${limit}`;

    try {
      const res = await fetchWithRetry(url);
      if (!res.ok) return [];
      const xml = await res.text();

      // Split XML by <entry>
      const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
      const entries = extractAll(entryRegex, xml);

      return entries.map((entry) => {
        const idUrl = entry.match(/<id>([\s\S]*?)<\/id>/)?.[1] || "";
        const arxivId = idUrl.split("/abs/").pop()?.split("v")[0] || "";
        
        const title = cleanXmlText(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "Untitled Preprint");
        const abstract = cleanXmlText(entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1] || "");
        const published = entry.match(/<published>([\s\S]*?)<\/published>/)?.[1];
        
        const authorRegex = /<author>\s*<name>([\s\S]*?)<\/name>\s*<\/author>/g;
        const authors = extractAll(authorRegex, entry).map((name) => ({ name: cleanXmlText(name) }));

        const categoryRegex = /<category\s+[^>]*?term="([^"]+)"/g;
        const topics = extractAll(categoryRegex, entry);

        // Map arXiv category keys (like cs.AI) to readable names
        const categories: string[] = [];
        if (topics.some(t => t.startsWith("cs."))) categories.push("Computer Science");
        if (topics.some(t => t.startsWith("math.") || t === "stat.TH")) categories.push("Mathematics");
        if (topics.some(t => t.startsWith("physics.") || t.startsWith("quant-ph") || t.startsWith("astro-ph") || t.startsWith("hep-"))) categories.push("Physics");
        if (categories.length === 0) categories.push("Physics"); // Arxiv default

        const pdfUrl = `https://arxiv.org/pdf/${arxivId}.pdf`;
        const landingUrl = `https://arxiv.org/abs/${arxivId}`;

        return {
          title,
          abstract,
          type: "PREPRINT",
          publicationDate: published ? new Date(published) : undefined,
          arxivId,
          canonicalUrl: landingUrl,
          openAccess: true,
          oaStatus: "green",
          authors,
          topics,
          categories,
          rawMetadata: entry,
          accessLocations: [
            {
              source: "arXiv (PDF)",
              url: pdfUrl,
              pdfUrl,
              type: "ARXIV",
              isOpenAccess: true,
            },
            {
              source: "arXiv (Landing Page)",
              url: landingUrl,
              type: "ARXIV",
              isOpenAccess: true,
            }
          ]
        };
      });
    } catch (e) {
      console.error("Error fetching or parsing arXiv feed:", e);
      return [];
    }
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    const cleanId = id.replace("arXiv:", "").trim();
    const url = `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(cleanId)}`;

    try {
      const res = await fetchWithRetry(url);
      if (!res.ok) return null;
      const xml = await res.text();

      const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/);
      if (!entryMatch) return null;
      const entry = entryMatch[1];

      const idUrl = entry.match(/<id>([\s\S]*?)<\/id>/)?.[1] || "";
      const arxivId = idUrl.split("/abs/").pop()?.split("v")[0] || cleanId;
      
      const title = cleanXmlText(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "Untitled Preprint");
      const abstract = cleanXmlText(entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1] || "");
      const published = entry.match(/<published>([\s\S]*?)<\/published>/)?.[1];
      
      const authorRegex = /<author>\s*<name>([\s\S]*?)<\/name>\s*<\/author>/g;
      const authors = extractAll(authorRegex, entry).map((name) => ({ name: cleanXmlText(name) }));

      const categoryRegex = /<category\s+[^>]*?term="([^"]+)"/g;
      const topics = extractAll(categoryRegex, entry);

      const categories: string[] = ["Physics"];
      if (topics.some(t => t.startsWith("cs."))) categories[0] = "Computer Science";
      else if (topics.some(t => t.startsWith("math."))) categories[0] = "Mathematics";

      const pdfUrl = `https://arxiv.org/pdf/${arxivId}.pdf`;
      const landingUrl = `https://arxiv.org/abs/${arxivId}`;

      return {
        title,
        abstract,
        type: "PREPRINT",
        publicationDate: published ? new Date(published) : undefined,
        arxivId,
        canonicalUrl: landingUrl,
        openAccess: true,
        oaStatus: "green",
        authors,
        topics,
        categories,
        rawMetadata: entry,
        accessLocations: [
          {
            source: "arXiv (PDF)",
            url: pdfUrl,
            pdfUrl,
            type: "ARXIV",
            isOpenAccess: true,
          },
          {
            source: "arXiv (Landing)",
            url: landingUrl,
            type: "ARXIV",
            isOpenAccess: true,
          }
        ]
      };
    } catch (e) {
      console.error("Error fetching or parsing arXiv work:", e);
      return null;
    }
  }
}
