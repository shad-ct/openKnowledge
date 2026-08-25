import { fetchJson } from "./fetchClient";
import { ProviderWork, ProviderAuthor, KnowledgeProvider } from "./types";

function reconstructAbstract(invertedIndex: Record<string, number[]> | null | undefined): string {
  if (!invertedIndex) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  return words.join(" ");
}

function cleanDoi(doiUrl: string | null | undefined): string | undefined {
  if (!doiUrl) return undefined;
  return doiUrl.replace(/^https:\/\/doi\.org\//, "").trim();
}

function mapOpenAlexType(oaType: string | null | undefined): string {
  if (!oaType) return "PAPER";
  switch (oaType.toLowerCase()) {
    case "article":
    case "journal-article":
      return "ARTICLE";
    case "book":
      return "BOOK";
    case "book-chapter":
      return "CONFERENCE_PAPER";
    case "preprint":
      return "PREPRINT";
    case "dissertation":
      return "DISSERTATION";
    case "report":
      return "REPORT";
    case "conference-paper":
      return "CONFERENCE_PAPER";
    case "essay":
      return "ESSAY";
    default:
      return "PAPER";
  }
}

// Map broad OpenAlex domains or high-level concepts to our taxonomy categories
function extractCategories(work: any): string[] {
  const categoriesSet = new Set<string>();
  
  // Try mapping via topics domains/fields
  if (work.topics && Array.isArray(work.topics)) {
    for (const t of work.topics) {
      if (t.domain?.display_name) {
        const d = t.domain.display_name.toLowerCase();
        if (d.includes("physical sciences")) categoriesSet.add("Physics");
        else if (d.includes("life sciences")) categoriesSet.add("Biology");
        else if (d.includes("health sciences")) categoriesSet.add("Medicine");
        else if (d.includes("social sciences")) categoriesSet.add("Sociology");
      }
      if (t.field?.display_name) {
        const f = t.field.display_name.toLowerCase();
        if (f.includes("mathematics")) categoriesSet.add("Mathematics");
        else if (f.includes("computer science")) categoriesSet.add("Computer Science");
        else if (f.includes("philosophy")) categoriesSet.add("Philosophy");
        else if (f.includes("psychology")) categoriesSet.add("Psychology");
        else if (f.includes("economics")) categoriesSet.add("Economics");
        else if (f.includes("history")) categoriesSet.add("History");
        else if (f.includes("literature")) categoriesSet.add("Literature");
        else if (f.includes("engineering")) categoriesSet.add("Engineering");
        else if (f.includes("astronomy")) categoriesSet.add("Astronomy");
      }
    }
  }

  // Fallback to concepts mapping
  if (work.concepts && Array.isArray(work.concepts)) {
    for (const c of work.concepts) {
      if (c.level === 0) {
        const name = c.display_name.toLowerCase();
        if (name === "physics") categoriesSet.add("Physics");
        else if (name === "mathematics") categoriesSet.add("Mathematics");
        else if (name === "computer science") categoriesSet.add("Computer Science");
        else if (name === "biology") categoriesSet.add("Biology");
        else if (name === "chemistry") categoriesSet.add("Chemistry");
        else if (name === "medicine") categoriesSet.add("Medicine");
        else if (name === "engineering") categoriesSet.add("Engineering");
        else if (name === "psychology") categoriesSet.add("Psychology");
        else if (name === "philosophy") categoriesSet.add("Philosophy");
        else if (name === "economics") categoriesSet.add("Economics");
        else if (name === "sociology") categoriesSet.add("Sociology");
        else if (name === "history") categoriesSet.add("History");
        else if (name === "art") categoriesSet.add("Art");
      }
    }
  }

  const result = Array.from(categoriesSet);
  return result.length > 0 ? result : ["Interdisciplinary"];
}

function parseOpenAlexWork(oaWork: any): ProviderWork {
  const doi = cleanDoi(oaWork.doi);
  const openAccess = oaWork.open_access?.is_oa ?? false;
  const oaStatus = oaWork.open_access?.oa_status ?? null;
  const canonicalUrl = oaWork.doi || oaWork.primary_location?.landing_page_url || oaWork.id;

  // Compile access locations
  const accessLocations: ProviderWork["accessLocations"] = [];
  
  if (oaWork.primary_location) {
    accessLocations.push({
      source: oaWork.primary_location.source?.display_name || "Publisher",
      url: oaWork.primary_location.landing_page_url || canonicalUrl,
      pdfUrl: oaWork.primary_location.pdf_url || undefined,
      type: "PUBLISHER",
      isOpenAccess: oaWork.primary_location.is_oa || false,
      license: oaWork.primary_location.license || undefined,
      version: oaWork.primary_location.version || undefined,
    });
  }

  if (oaWork.locations && Array.isArray(oaWork.locations)) {
    for (const loc of oaWork.locations) {
      // Don't duplicate primary location
      if (loc.landing_page_url === oaWork.primary_location?.landing_page_url) continue;
      if (!loc.landing_page_url && !loc.pdf_url) continue;

      let sourceName = loc.source?.display_name || "Repository";
      let locType = "OTHER";
      if (sourceName.toLowerCase().includes("arxiv")) locType = "ARXIV";
      else if (sourceName.toLowerCase().includes("pmc") || sourceName.toLowerCase().includes("pubmed")) locType = "EUROPE_PMC";

      accessLocations.push({
        source: sourceName,
        url: loc.landing_page_url || loc.pdf_url || canonicalUrl,
        pdfUrl: loc.pdf_url || undefined,
        type: locType,
        isOpenAccess: loc.is_oa || false,
        license: loc.license || undefined,
        version: loc.version || undefined,
      });
    }
  }

  // Extract authors
  const authors = (oaWork.authorships || []).map((a: any) => ({
    name: a.author.display_name,
    openAlexId: a.author.id ? a.author.id.replace("https://openalex.org/", "") : undefined,
    orcid: a.author.orcid ? a.author.orcid.replace("https://orcid.org/", "") : undefined,
  }));

  // Extract topics
  const topics: string[] = [];
  if (oaWork.topics && Array.isArray(oaWork.topics)) {
    for (const t of oaWork.topics) {
      if (t.display_name) topics.push(t.display_name);
    }
  }
  if (oaWork.concepts && Array.isArray(oaWork.concepts)) {
    for (const c of oaWork.concepts) {
      if (c.level > 0 && c.score > 0.3 && !topics.includes(c.display_name)) {
        topics.push(c.display_name);
      }
    }
  }

  // Extract citation relationships and references
  const references = (oaWork.referenced_works || []).map((ref: string) => ref.replace("https://openalex.org/", ""));
  const relatedWorks = (oaWork.related_works || []).map((rel: string) => rel.replace("https://openalex.org/", ""));

  return {
    title: oaWork.title || "Untitled Work",
    subtitle: undefined,
    description: undefined,
    abstract: reconstructAbstract(oaWork.abstract_inverted_index),
    type: mapOpenAlexType(oaWork.type),
    publicationDate: oaWork.publication_date ? new Date(oaWork.publication_date) : undefined,
    language: oaWork.language || undefined,
    publisher: oaWork.primary_location?.source?.publisher || undefined,
    journal: oaWork.primary_location?.source?.display_name || undefined,
    volume: oaWork.biblio?.volume || undefined,
    issue: oaWork.biblio?.issue || undefined,
    pages: (oaWork.biblio?.first_page && oaWork.biblio?.last_page) 
      ? `${oaWork.biblio.first_page}-${oaWork.biblio.last_page}` 
      : oaWork.biblio?.first_page || undefined,
    doi,
    isbn: undefined,
    arxivId: oaWork.ids?.arxiv ? oaWork.ids.arxiv.replace("https://arxiv.org/abs/", "") : undefined,
    pmid: oaWork.ids?.pmid ? oaWork.ids.pmid.replace("https://pubmed.ncbi.nlm.nih.gov/", "") : undefined,
    pmcid: oaWork.ids?.pmcid ? oaWork.ids.pmcid.replace("https://www.ncbi.nlm.nih.gov/pmc/articles/", "") : undefined,
    openAccess,
    oaStatus,
    canonicalUrl,
    coverUrl: undefined,
    citationCount: oaWork.cited_by_count || 0,
    authors,
    topics: topics.slice(0, 10), // cap topics
    categories: extractCategories(oaWork),
    rawMetadata: oaWork,
    accessLocations,
    references,
    relatedWorks,
  };
}

export class OpenAlexClient implements KnowledgeProvider {
  name = "OpenAlex";

  async search(query: string, options: { perPage?: number; page?: number } = {}): Promise<ProviderWork[]> {
    const perPage = options.perPage || 20;
    const page = options.page || 1;
    const politeParam = process.env.UNPAYWALL_EMAIL ? `&mailto=${process.env.UNPAYWALL_EMAIL}` : "";
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}${politeParam}`;
    
    interface OpenAlexResult {
      results: any[];
    }
    const data = await fetchJson<OpenAlexResult>(url);
    if (!data || !data.results) return [];

    return data.results.map(parseOpenAlexWork);
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    const cleanId = id.includes("/") ? id.substring(id.lastIndexOf("/") + 1) : id;
    const politeParam = process.env.UNPAYWALL_EMAIL ? `?mailto=${process.env.UNPAYWALL_EMAIL}` : "";
    const url = `https://api.openalex.org/works/${cleanId}${politeParam}`;

    const data = await fetchJson<any>(url);
    if (!data) return null;

    return parseOpenAlexWork(data);
  }

  async getAuthor(id: string): Promise<ProviderAuthor | null> {
    const cleanId = id.includes("/") ? id.substring(id.lastIndexOf("/") + 1) : id;
    const politeParam = process.env.UNPAYWALL_EMAIL ? `?mailto=${process.env.UNPAYWALL_EMAIL}` : "";
    const url = `https://api.openalex.org/authors/${cleanId}${politeParam}`;

    const data = await fetchJson<any>(url);
    if (!data) return null;

    return {
      name: data.display_name || "Unknown Author",
      orcid: data.orcid ? data.orcid.replace("https://orcid.org/", "") : undefined,
      openAlexId: cleanId,
      semanticScholarId: data.ids?.semantic_scholar || undefined,
      bio: data.summary_stats ? `Citations: ${data.summary_stats.cited_by_count || 0} across ${data.works_count || 0} works. H-index: ${data.summary_stats.h_index || 0}.` : undefined,
      avatarUrl: undefined,
    };
  }

  async searchAuthors(query: string, options: { perPage?: number; page?: number } = {}): Promise<ProviderAuthor[]> {
    const perPage = options.perPage || 10;
    const page = options.page || 1;
    const politeParam = process.env.UNPAYWALL_EMAIL ? `&mailto=${process.env.UNPAYWALL_EMAIL}` : "";
    const url = `https://api.openalex.org/authors?search=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}${politeParam}`;

    interface OpenAlexAuthorsResult {
      results: any[];
    }
    const data = await fetchJson<OpenAlexAuthorsResult>(url);
    if (!data || !data.results) return [];

    return data.results.map((a: any) => ({
      name: a.display_name || "Unknown Author",
      orcid: a.orcid ? a.orcid.replace("https://orcid.org/", "") : undefined,
      openAlexId: a.id ? a.id.replace("https://openalex.org/", "") : undefined,
      semanticScholarId: a.ids?.semantic_scholar || undefined,
      bio: a.summary_stats ? `Citations: ${a.summary_stats.cited_by_count || 0} across ${a.works_count || 0} works.` : undefined,
      avatarUrl: undefined,
    }));
  }
}
