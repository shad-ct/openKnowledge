import { fetchJson } from "./fetchClient";
import { ProviderWork, KnowledgeProvider } from "./types";

interface GutenbergBook {
  id: number;
  title: string;
  authors: { name: string; birth_year?: number; death_year?: number }[];
  subjects: string[];
  bookshelves: string[];
  languages: string[];
  media_type: string;
  formats: Record<string, string>;
  download_count: number;
}

export class GutenbergClient implements KnowledgeProvider {
  name = "Project Gutenberg";

  async search(query: string, options: { perPage?: number } = {}): Promise<ProviderWork[]> {
    const url = `https://gutendex.com/books/?search=${encodeURIComponent(query)}`;

    interface SearchResult {
      results?: GutenbergBook[];
    }
    const data = await fetchJson<SearchResult>(url);
    if (!data || !data.results) return [];

    return data.results.map((book) => {
      // Find read online link (HTML format preferred)
      const readUrl = 
        book.formats["text/html"] || 
        book.formats["text/html; charset=utf-8"] || 
        book.formats["text/plain"] || 
        book.formats["text/plain; charset=utf-8"] || 
        Object.values(book.formats)[0] || 
        `https://www.gutenberg.org/ebooks/${book.id}`;

      const epubUrl = book.formats["application/epub+zip"];

      return {
        title: book.title,
        type: "LITERATURE",
        openAccess: true,
        oaStatus: "gold", // Public domain is open access
        authors: book.authors.map((a) => ({ name: a.name })),
        topics: book.subjects,
        categories: ["Literature"],
        rawMetadata: book,
        canonicalUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
        citationCount: book.download_count || 0,
        accessLocations: [
          {
            source: "Project Gutenberg (Read Online)",
            url: readUrl,
            type: "PROJECT_GUTENBERG",
            isOpenAccess: true,
          },
          ...(epubUrl ? [{
            source: "Project Gutenberg (EPUB)",
            url: epubUrl,
            type: "PROJECT_GUTENBERG",
            isOpenAccess: true,
          }] : [])
        ]
      };
    });
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    const cleanId = id.replace("gutenberg:", "").trim();
    const url = `https://gutendex.com/books/${cleanId}`;

    const data = await fetchJson<GutenbergBook>(url);
    if (!data) return null;

    const readUrl = 
      data.formats["text/html"] || 
      data.formats["text/html; charset=utf-8"] || 
      data.formats["text/plain"] || 
      Object.values(data.formats)[0] || 
      `https://www.gutenberg.org/ebooks/${data.id}`;

    return {
      title: data.title,
      type: "LITERATURE",
      openAccess: true,
      oaStatus: "gold",
      authors: data.authors.map((a) => ({ name: a.name })),
      topics: data.subjects,
      categories: ["Literature"],
      rawMetadata: data,
      canonicalUrl: `https://www.gutenberg.org/ebooks/${data.id}`,
      citationCount: data.download_count || 0,
      accessLocations: [
        {
          source: "Project Gutenberg (Read)",
          url: readUrl,
          type: "PROJECT_GUTENBERG",
          isOpenAccess: true,
        }
      ]
    };
  }
}
