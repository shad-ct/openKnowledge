/**
 * Resilient HTTP Fetch client with timeout, retries, and exponential backoff.
 */

const DEFAULT_TIMEOUT = 10000; // 10s
const MAX_RETRIES = 3;

interface FetchOptions extends RequestInit {
  timeout?: number;
  retries?: number;
}

export async function fetchWithRetry(url: string, options: FetchOptions = {}): Promise<Response> {
  const { timeout = DEFAULT_TIMEOUT, retries = MAX_RETRIES, ...init } = options;

  const email = process.env.UNPAYWALL_EMAIL || "knowledge-library@example.com";
  
  // Set polite headers for academic APIs
  const headers = new Headers(init.headers || {});
  if (!headers.has("User-Agent")) {
    headers.set("User-Agent", `KnowledgeLibrary/1.0 (mailto:${email})`);
  }

  let attempt = 0;
  while (attempt < retries) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...init,
        headers,
        signal: controller.signal,
      });

      clearTimeout(id);

      // Handle rate limits (429) or temporary server errors (500, 502, 503, 504)
      if (response.status === 429 || response.status >= 500) {
        attempt++;
        if (attempt >= retries) {
          return response; // Return whatever error response we got
        }
        
        // Wait with exponential backoff (e.g. 500ms, 1000ms, 2000ms)
        const delay = Math.pow(2, attempt) * 250;
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }

      return response;
    } catch (err: any) {
      clearTimeout(id);
      attempt++;
      
      if (attempt >= retries) {
        throw new Error(`Failed to fetch ${url} after ${retries} attempts: ${err.message || err}`);
      }

      const delay = Math.pow(2, attempt) * 250;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error(`Failed to fetch ${url}: Max retries exceeded`);
}

export async function fetchJson<T>(url: string, options: FetchOptions = {}): Promise<T | null> {
  try {
    const res = await fetchWithRetry(url, options);
    if (!res.ok) {
      console.warn(`Fetch returned non-OK status: ${res.status} for ${url}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (error) {
    console.error(`Error fetching JSON from ${url}:`, error);
    return null;
  }
}
