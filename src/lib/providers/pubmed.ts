import { EuropePMCClient } from "./europepmc";
import { ProviderWork, KnowledgeProvider } from "./types";

export class PubmedClient implements KnowledgeProvider {
  name = "PubMed";
  private epc = new EuropePMCClient();

  async search(query: string, options?: any): Promise<ProviderWork[]> {
    // Forward search to Europe PMC with added source filter if preferred
    return this.epc.search(`${query} SRC:MED`, options);
  }

  async getWork(id: string): Promise<ProviderWork | null> {
    // Lookup by pmid
    const cleanId = id.replace("pmid:", "").replace("PMID:", "").trim();
    return this.epc.getWork(`ext_id:${cleanId} src:med`);
  }
}
