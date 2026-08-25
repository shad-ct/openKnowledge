import { fetchJson } from "./fetchClient";
import { ProviderWork, ProviderAuthor, KnowledgeProvider } from "./types";

interface OpenLibraryDoc {
  title: string;
  subtitle?: string;
  author_name?: string[];
  first_publish_year?: number;
  isbn?: string[];
  cover_i?: number;
  subject?: string[];
  key: string;
  publisher?: string[];
  language?: string[];
}

export class OpenLibraryClient implements KnowledgeProvider {
  name = "Open Library";

  async search(query: string, options: { perPage?: number } = {}): Promise<ProviderWork[]> {
    const limit = options.perPage || 10;
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=${limit}`;

    interface SearchResult {
      docs: OpenLibraryDoc[];
    }
    const data = await fetchJson<SearchResult>(url);
    if (!data || !data.docs) return [];

    return data.docs.map((doc) => {
      const isbn = doc.isbn && doc.isbn.length > 0 ? doc.isbn[0] : undefined;
      const coverUrl = doc.cover_i 
        ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` 
        : undefined;

      const publicationDate = doc.first_publish_year 
        ? new Date(doc.first_publish_year, 0, 1) 
        : undefined;

      const authors = (doc.author_name || []).map((name) => ({ name }));

      return {
        title: doc.title,
        subtitle: doc.subtitle,
        description: undefined,
        abstract: undefined,
        type: "BOOK",
        publicationDate,
        language: doc.language && doc.language.length > 0 ? doc.language[0] : "en",
        publisher: doc.publisher && doc.publisher.length > 0 ? doc.publisher[0] : undefined,
        isbn,
        coverUrl,
        openAccess: false,
        authors,
        topics: doc.subject ? doc.subject.slice(0, 5) : [],
        categories: ["Literature"], // default broad category for Open Library classic books
        rawMetadata: doc,
        accessLocations: isbn ? [{
          source: "Open Library",
          url: `https://openlibrary.org/isbn/${isbn}`,
          type: "OPEN_LIBRARY",
          isOpenAccess: false,
        }] : [],
      };
    });
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    // id can be a key like OL1234W or OL1234M
    const cleanId = id.startsWith("/") ? id : `/works/${id}`;
    const url = `https://openlibrary.org${cleanId}.json`;

    const data = await fetchJson<any>(url);
    if (!data) return null;

    // Get author names if keys exist
    const authors: { name: string }[] = [];
    if (data.authors && Array.isArray(data.authors)) {
      for (const authRef of data.authors) {
        const authKey = authRef.author?.key || authRef.key;
        if (authKey) {
          const authData = await fetchJson<any>(`https://openlibrary.org${authKey}.json`);
          if (authData && authData.name) {
            authors.push({ name: authData.name });
          }
        }
      }
    }

    const coverUrl = data.covers && data.covers.length > 0 
      ? `https://covers.openlibrary.org/b/id/${data.covers[0]}-L.jpg` 
      : undefined;

    let description = "";
    if (typeof data.description === "string") {
      description = data.description;
    } else if (data.description && typeof data.description.value === "string") {
      description = data.description.value;
    }

    return {
      title: data.title || "Untitled Book",
      subtitle: data.subtitle,
      description: description || undefined,
      abstract: description || undefined,
      type: "BOOK",
      publicationDate: data.created?.value ? new Date(data.created.value) : undefined,
      coverUrl,
      openAccess: false,
      authors,
      topics: data.subjects ? data.subjects.slice(0, 8) : [],
      categories: ["Literature"],
      rawMetadata: data,
      accessLocations: [],
    };
  }
}
