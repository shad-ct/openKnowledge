import { fetchJson } from "./fetchClient";
import { ProviderWork, KnowledgeProvider } from "./types";

interface GoogleBookVolume {
  id: string;
  volumeInfo: {
    title: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    description?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    categories?: string[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
    previewLink?: string;
    language?: string;
  };
  saleInfo?: {
    buyLink?: string;
  };
}

export class GoogleBooksClient implements KnowledgeProvider {
  name = "Google Books";

  async search(query: string, options: { perPage?: number } = {}): Promise<ProviderWork[]> {
    const limit = options.perPage || 10;
    const apiKeyParam = process.env.GOOGLE_BOOKS_API_KEY ? `&key=${process.env.GOOGLE_BOOKS_API_KEY}` : "";
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=${limit}${apiKeyParam}`;

    interface SearchResult {
      items?: GoogleBookVolume[];
    }
    const data = await fetchJson<SearchResult>(url);
    if (!data || !data.items) return [];

    return data.items.map((item) => {
      const info = item.volumeInfo;
      const isbnObj = info.industryIdentifiers?.find((id) => id.type === "ISBN_13" || id.type === "ISBN_10");
      const isbn = isbnObj?.identifier;

      const coverUrl = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
      // Convert http to https for security
      const secureCoverUrl = coverUrl ? coverUrl.replace(/^http:\/\//, "https://") : undefined;

      let publicationDate: Date | undefined;
      if (info.publishedDate) {
        try {
          publicationDate = new Date(info.publishedDate);
        } catch {
          // ignore parsing error
        }
      }

      const authors = (info.authors || []).map((name) => ({ name }));

      // Map google categories to our broad taxonomy where possible
      const categories: string[] = [];
      if (info.categories) {
        for (const cat of info.categories) {
          const c = cat.toLowerCase();
          if (c.includes("philosophy")) categories.push("Philosophy");
          else if (c.includes("history")) categories.push("History");
          else if (c.includes("science")) categories.push("Physics");
          else if (c.includes("psychology")) categories.push("Psychology");
          else if (c.includes("computers") || c.includes("technology")) categories.push("Computer Science");
          else if (c.includes("fiction") || c.includes("literature")) categories.push("Literature");
        }
      }
      if (categories.length === 0) categories.push("Literature");

      return {
        title: info.title,
        subtitle: info.subtitle,
        description: info.description,
        abstract: info.description,
        type: "BOOK",
        publicationDate,
        language: info.language || "en",
        publisher: info.publisher,
        isbn,
        coverUrl: secureCoverUrl,
        openAccess: false,
        authors,
        topics: info.categories || [],
        categories,
        rawMetadata: item,
        accessLocations: item.saleInfo?.buyLink ? [{
          source: "Google Play Books",
          url: item.saleInfo.buyLink,
          type: "PUBLISHER",
          isOpenAccess: false,
        }] : [],
      };
    });
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    const apiKeyParam = process.env.GOOGLE_BOOKS_API_KEY ? `?key=${process.env.GOOGLE_BOOKS_API_KEY}` : "";
    const url = `https://www.googleapis.com/books/v1/volumes/${id}${apiKeyParam}`;

    const data = await fetchJson<GoogleBookVolume>(url);
    if (!data) return null;

    const info = data.volumeInfo;
    const isbnObj = info.industryIdentifiers?.find((id) => id.type === "ISBN_13" || id.type === "ISBN_10");
    const isbn = isbnObj?.identifier;

    const coverUrl = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
    const secureCoverUrl = coverUrl ? coverUrl.replace(/^http:\/\//, "https://") : undefined;

    return {
      title: info.title,
      subtitle: info.subtitle,
      description: info.description,
      abstract: info.description,
      type: "BOOK",
      publicationDate: info.publishedDate ? new Date(info.publishedDate) : undefined,
      language: info.language || "en",
      publisher: info.publisher,
      isbn,
      coverUrl: secureCoverUrl,
      openAccess: false,
      authors: (info.authors || []).map((name) => ({ name })),
      topics: info.categories || [],
      categories: ["Literature"],
      rawMetadata: data,
      accessLocations: [],
    };
  }
}
