export interface ProviderAccessLocation {
  source: string; // e.g. "PUBLISHER", "ARXIV", "CORE", etc.
  url: string;
  pdfUrl?: string;
  type: string; // e.g. "publisher", "repository", "open_access"
  isOpenAccess: boolean;
  license?: string;
  version?: string;
}

export interface ProviderWork {
  title: string;
  subtitle?: string;
  description?: string;
  abstract?: string;
  type: string; // "PAPER" | "BOOK" | "ESSAY" | "THESIS" | "PREPRINT" | "OTHER" etc.
  publicationDate?: Date;
  language?: string;
  publisher?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  isbn?: string;
  arxivId?: string;
  pmid?: string;
  pmcid?: string;
  openAccess: boolean;
  oaStatus?: string;
  canonicalUrl?: string;
  coverUrl?: string;
  citationCount?: number;
  authors: {
    name: string;
    openAlexId?: string;
    orcid?: string;
  }[];
  topics: string[];
  categories: string[];
  rawMetadata: any;
  accessLocations: ProviderAccessLocation[];
  references?: string[]; // IDs or DOIs referenced
  relatedWorks?: string[]; // IDs or DOIs related
}

export interface ProviderAuthor {
  name: string;
  orcid?: string;
  openAlexId?: string;
  semanticScholarId?: string;
  bio?: string;
  avatarUrl?: string;
}

export interface KnowledgeProvider {
  name: string;
  search(query: string, options?: any): Promise<ProviderWork[]>;
  getWork(id: string): Promise<ProviderWork | null>;
  getAuthor?(id: string): Promise<ProviderAuthor | null>;
}
