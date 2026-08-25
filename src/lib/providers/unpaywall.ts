import { fetchJson } from "./fetchClient";
import { ProviderAccessLocation } from "./types";

interface UnpaywallLocation {
  url: string;
  url_for_pdf: string | null;
  host_type: string;
  license: string | null;
  version: string | null;
  repository_institution: string | null;
}

interface UnpaywallResponse {
  doi: string;
  is_oa: boolean;
  oa_status: string;
  best_oa_location: UnpaywallLocation | null;
  oa_locations: UnpaywallLocation[];
}

export class UnpaywallClient {
  async findAccess(doi: string): Promise<ProviderAccessLocation[]> {
    const email = process.env.UNPAYWALL_EMAIL || "knowledge-library@example.com";
    const url = `https://api.unpaywall.org/v2/${encodeURIComponent(doi)}?email=${encodeURIComponent(email)}`;

    const data = await fetchJson<UnpaywallResponse>(url);
    if (!data) return [];

    const locations: ProviderAccessLocation[] = [];

    if (data.best_oa_location) {
      locations.push({
        source: data.best_oa_location.repository_institution || "Unpaywall Best OA",
        url: data.best_oa_location.url,
        pdfUrl: data.best_oa_location.url_for_pdf || undefined,
        type: data.best_oa_location.host_type.toUpperCase(),
        isOpenAccess: true,
        license: data.best_oa_location.license || undefined,
        version: data.best_oa_location.version || undefined,
      });
    }

    if (data.oa_locations && Array.isArray(data.oa_locations)) {
      for (const loc of data.oa_locations) {
        // Skip duplicate of best location
        if (loc.url === data.best_oa_location?.url) continue;

        locations.push({
          source: loc.repository_institution || "Unpaywall Repository",
          url: loc.url,
          pdfUrl: loc.url_for_pdf || undefined,
          type: loc.host_type.toUpperCase(),
          isOpenAccess: true,
          license: loc.license || undefined,
          version: loc.version || undefined,
        });
      }
    }

    return locations;
  }
}
