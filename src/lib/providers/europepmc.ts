import { fetchJson } from "./fetchClient";
import { ProviderWork, KnowledgeProvider } from "./types";

interface EuropePMCRecord {
  id: string;
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title: string;
  authorString?: string;
  journalTitle?: string;
  pubYear?: string;
  abstractText?: string;
  isOpenAccess?: string;
  inEPMC?: string;
  inPMC?: string;
  citationCount?: number;
}

export class EuropePMCClient implements KnowledgeProvider {
  name = "Europe PMC";

  async search(query: string, options: { perPage?: number } = {}): Promise<ProviderWork[]> {
    const limit = options.perPage || 10;
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}&format=json&pageSize=${limit}`;

    interface SearchResult {
      resultList?: { result?: EuropePMCRecord[] };
    }
    const data = await fetchJson<SearchResult>(url);
    if (!data || !data.resultList?.result) return [];

    return data.resultList.result.map((record) => {
      const openAccess = record.isOpenAccess === "Y";
      const authors = record.authorString 
        ? record.authorString.split(", ").map((name) => ({ name })) 
        : [];

      const accessLocations: ProviderWork["accessLocations"] = [];
      if (record.doi) {
        accessLocations.push({
          source: "Publisher via DOI",
          url: `https://doi.org/${record.doi}`,
          type: "PUBLISHER",
          isOpenAccess: openAccess,
        });
      }
      if (record.pmcid) {
        accessLocations.push({
          source: "Europe PMC PMC",
          url: `https://www.ncbi.nlm.nih.gov/pmc/articles/${record.pmcid}`,
          pdfUrl: `https://www.ncbi.nlm.nih.gov/pmc/articles/${record.pmcid}/pdf/`,
          type: "EUROPE_PMC",
          isOpenAccess: true,
        });
      }

      return {
        title: record.title || "Untitled Paper",
        abstract: record.abstractText,
        type: "ARTICLE",
        publicationDate: record.pubYear ? new Date(parseInt(record.pubYear), 0, 1) : undefined,
        journal: record.journalTitle,
        doi: record.doi,
        pmid: record.pmid,
        pmcid: record.pmcid,
        openAccess,
        authors,
        topics: ["Biomedical", "Medicine"],
        categories: ["Medicine", "Biology"],
        rawMetadata: record,
        accessLocations,
      };
    });
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    // Lookup by pmid or pmcid
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(id)}&format=json`;

    interface SearchResult {
      resultList?: { result?: EuropePMCRecord[] };
    }
    const data = await fetchJson<SearchResult>(url);
    if (!data || !data.resultList?.result || data.resultList.result.length === 0) return null;

    const record = data.resultList.result[0];
    const openAccess = record.isOpenAccess === "Y";
    
    return {
      title: record.title || "Untitled Paper",
      abstract: record.abstractText,
      type: "ARTICLE",
      publicationDate: record.pubYear ? new Date(parseInt(record.pubYear), 0, 1) : undefined,
      journal: record.journalTitle,
      doi: record.doi,
      pmid: record.pmid,
      pmcid: record.pmcid,
      openAccess,
      authors: record.authorString ? record.authorString.split(", ").map((name) => ({ name })) : [],
      topics: ["Medicine"],
      categories: ["Medicine"],
      rawMetadata: record,
      accessLocations: [],
    };
  }
}
