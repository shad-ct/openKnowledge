import { fetchJson } from "./fetchClient";
import { ProviderWork, KnowledgeProvider } from "./types";

interface CrossrefAuthor {
  given?: string;
  family?: string;
  ORCID?: string;
  name?: string;
}

interface CrossrefWorkMessage {
  title?: string[];
  subtitle?: string[];
  author?: CrossrefAuthor[];
  publisher?: string;
  "container-title"?: string[];
  volume?: string;
  issue?: string;
  page?: string;
  DOI?: string;
  ISBN?: string[];
  ISSN?: string[];
  published?: { "date-parts"?: number[][] };
  "published-print"?: { "date-parts"?: number[][] };
  "published-online"?: { "date-parts"?: number[][] };
  subject?: string[];
  reference?: { DOI?: string; article_title?: string; author?: string; year?: string }[];
}

export class CrossrefClient implements KnowledgeProvider {
  name = "Crossref";

  async search(query: string, options: { perPage?: number } = {}): Promise<ProviderWork[]> {
    const limit = options.perPage || 10;
    const politeParam = process.env.UNPAYWALL_EMAIL ? `&mailto=${process.env.UNPAYWALL_EMAIL}` : "";
    const url = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${limit}${politeParam}`;

    interface SearchResult {
      message?: { items?: CrossrefWorkMessage[] };
    }
    const data = await fetchJson<SearchResult>(url);
    if (!data || !data.message?.items) return [];

    return data.message.items.map((item) => this.parseMessage(item));
  }

  async getWork(doi: string): Promise<ProviderWork | null> {
    const cleanDoi = doi.replace(/^https:\/\/doi\.org\//, "").trim();
    const politeParam = process.env.UNPAYWALL_EMAIL ? `?mailto=${process.env.UNPAYWALL_EMAIL}` : "";
    const url = `https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}${politeParam}`;

    interface DetailResult {
      message?: CrossrefWorkMessage;
    }
    const data = await fetchJson<DetailResult>(url);
    if (!data || !data.message) return null;

    return this.parseMessage(data.message);
  }

  private parseMessage(msg: CrossrefWorkMessage): ProviderWork {
    const doi = msg.DOI;
    const title = msg.title && msg.title.length > 0 ? msg.title[0] : "Untitled Work";
    const subtitle = msg.subtitle && msg.subtitle.length > 0 ? msg.subtitle[0] : undefined;
    const journal = msg["container-title"] && msg["container-title"].length > 0 ? msg["container-title"][0] : undefined;

    // Authors mapping
    const authors = (msg.author || []).map((a) => {
      let name = "";
      if (a.name) {
        name = a.name;
      } else {
        name = [a.given, a.family].filter(Boolean).join(" ");
      }
      return {
        name: name || "Unknown Author",
        orcid: a.ORCID ? a.ORCID.replace(/^https:\/\/orcid\.org\//, "") : undefined,
      };
    });

    // Date parsing
    let publicationDate: Date | undefined;
    const dateParts = 
      msg.published?.["date-parts"]?.[0] || 
      msg["published-print"]?.["date-parts"]?.[0] || 
      msg["published-online"]?.["date-parts"]?.[0];
    
    if (dateParts && dateParts.length > 0) {
      const year = dateParts[0];
      const month = dateParts.length > 1 ? dateParts[1] - 1 : 0;
      const day = dateParts.length > 2 ? dateParts[2] : 1;
      publicationDate = new Date(year, month, day);
    }

    // References DOIs
    const references = (msg.reference || [])
      .map((ref) => ref.DOI)
      .filter((doi): doi is string => !!doi);

    // Topics from subject array
    const topics = msg.subject || [];

    // Broad categories mapping
    const categories: string[] = [];
    if (topics.length > 0) {
      for (const topic of topics) {
        const t = topic.toLowerCase();
        if (t.includes("physics")) categories.push("Physics");
        else if (t.includes("mathematics") || t.includes("statistics")) categories.push("Mathematics");
        else if (t.includes("computer") || t.includes("software")) categories.push("Computer Science");
        else if (t.includes("biolog") || t.includes("genetic") || t.includes("ecology")) categories.push("Biology");
        else if (t.includes("medicin") || t.includes("health") || t.includes("clinical")) categories.push("Medicine");
        else if (t.includes("philosoph")) categories.push("Philosophy");
        else if (t.includes("psycholog")) categories.push("Psychology");
        else if (t.includes("econom")) categories.push("Economics");
        else if (t.includes("sociolog") || t.includes("social")) categories.push("Sociology");
        else if (t.includes("history")) categories.push("History");
      }
    }
    if (categories.length === 0) categories.push("Interdisciplinary");

    return {
      title,
      subtitle,
      type: "PAPER", // Default type for Crossref scholarly works
      publicationDate,
      publisher: msg.publisher,
      journal,
      volume: msg.volume,
      issue: msg.issue,
      pages: msg.page,
      doi,
      isbn: msg.ISBN && msg.ISBN.length > 0 ? msg.ISBN[0] : undefined,
      openAccess: false, // Crossref doesn't consistently track open access, Unpaywall/OpenAlex will resolve this
      authors,
      topics,
      categories,
      rawMetadata: msg,
      accessLocations: doi ? [{
        source: "Publisher via Crossref",
        url: `https://doi.org/${doi}`,
        type: "PUBLISHER",
        isOpenAccess: false,
      }] : [],
      references,
    };
  }
}
