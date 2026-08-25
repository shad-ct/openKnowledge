import { fetchJson } from "./fetchClient";
import { ProviderWork, KnowledgeProvider } from "./types";

export class CoreClient implements KnowledgeProvider {
  name = "CORE";

  async search(query: string, options: { perPage?: number } = {}): Promise<ProviderWork[]> {
    const apiKey = process.env.CORE_API_KEY;
    if (!apiKey) {
      // Fail silently if API key is not configured (as required by the prompt)
      return [];
    }

    const limit = options.perPage || 10;
    const url = `https://api.core.ac.uk/v3/search/works?q=${encodeURIComponent(query)}&limit=${limit}`;

    interface CoreDoc {
      id: string;
      title: string;
      abstract?: string;
      publishedDate?: string;
      doi?: string;
      downloadUrl?: string;
      fullTextUrl?: string;
      authors?: { name: string }[];
      subjects?: string[];
      publisher?: string;
    }

    interface SearchResult {
      results?: CoreDoc[];
    }

    const data = await fetchJson<SearchResult>(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (!data || !data.results) return [];

    return data.results.map((doc) => {
      const openAccess = !!doc.downloadUrl;
      const authors = (doc.authors || []).map((a) => ({ name: a.name }));

      const accessLocations: ProviderWork["accessLocations"] = [];
      if (doc.downloadUrl) {
        accessLocations.push({
          source: "CORE Repository (PDF)",
          url: doc.downloadUrl,
          pdfUrl: doc.downloadUrl,
          type: "CORE",
          isOpenAccess: true,
        });
      }
      if (doc.fullTextUrl) {
        accessLocations.push({
          source: "CORE Repository (Full Text)",
          url: doc.fullTextUrl,
          type: "CORE",
          isOpenAccess: true,
        });
      }

      return {
        title: doc.title || "Untitled Paper",
        abstract: doc.abstract,
        type: "PAPER",
        publicationDate: doc.publishedDate ? new Date(doc.publishedDate) : undefined,
        doi: doc.doi,
        openAccess,
        authors,
        topics: doc.subjects || [],
        categories: ["Interdisciplinary"],
        rawMetadata: doc,
        accessLocations,
      };
    });
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    const apiKey = process.env.CORE_API_KEY;
    if (!apiKey) return null;

    const url = `https://api.core.ac.uk/v3/works/${encodeURIComponent(id)}`;
    const data = await fetchJson<any>(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });
    if (!data) return null;

    return {
      title: data.title || "Untitled Paper",
      abstract: data.abstract,
      type: "PAPER",
      publicationDate: data.publishedDate ? new Date(data.publishedDate) : undefined,
      doi: data.doi,
      openAccess: !!data.downloadUrl,
      authors: (data.authors || []).map((a: any) => ({ name: a.name })),
      topics: data.subjects || [],
      categories: ["Interdisciplinary"],
      rawMetadata: data,
      accessLocations: [],
    };
  }
}
