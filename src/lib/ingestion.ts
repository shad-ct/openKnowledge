import { db } from "./db";
import { ProviderWork } from "./providers/types";

// Helper to normalize strings for title comparison
function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export async function findExistingWork(work: ProviderWork) {
  // 1. Deduplicate by DOI
  if (work.doi) {
    const existing = await db.work.findUnique({
      where: { doi: work.doi },
      include: { authors: true, topics: true, categories: true, accessLocations: true },
    });
    if (existing) return existing;
  }

  // 2. Deduplicate by arXiv ID
  if (work.arxivId) {
    const existing = await db.work.findFirst({
      where: { arxivId: work.arxivId },
      include: { authors: true, topics: true, categories: true, accessLocations: true },
    });
    if (existing) return existing;
  }

  // 3. Deduplicate by ISBN
  if (work.isbn) {
    const existing = await db.work.findUnique({
      where: { isbn: work.isbn },
      include: { authors: true, topics: true, categories: true, accessLocations: true },
    });
    if (existing) return existing;
  }

  // 4. Deduplicate by PMID
  if (work.pmid) {
    const existing = await db.work.findFirst({
      where: { pmid: work.pmid },
      include: { authors: true, topics: true, categories: true, accessLocations: true },
    });
    if (existing) return existing;
  }

  // 5. Deduplicate by normalized title + first author name + year
  if (work.title && work.authors && work.authors.length > 0 && work.publicationDate) {
    const normTitle = normalizeString(work.title);
    const firstAuthor = work.authors[0].name.toLowerCase();
    const year = work.publicationDate.getFullYear();

    const candidates = await db.work.findMany({
      where: {
        title: {
          contains: work.title.substring(0, 20), // coarse search first
        },
      },
      include: { authors: true, topics: true, categories: true, accessLocations: true },
    });

    for (const cand of candidates) {
      const candYear = cand.publicationDate?.getFullYear();
      if (candYear === year && normalizeString(cand.title) === normTitle) {
        // Check if any author matches
        const hasAuthorMatch = cand.authors.some(
          (a) => a.name.toLowerCase().includes(firstAuthor) || firstAuthor.includes(a.name.toLowerCase())
        );
        if (hasAuthorMatch) {
          return cand;
        }
      }
    }
  }

  return null;
}

export async function ingestWork(work: ProviderWork, sourceName: string, externalId: string) {
  try {
    // Check if work already exists
    const existing = await findExistingWork(work);

    if (existing) {
      // Enrichment: Add source record if not present
      const existingSource = await db.sourceRecord.findFirst({
        where: {
          workId: existing.id,
          source: sourceName,
          externalId,
        },
      });

      if (!existingSource) {
        await db.sourceRecord.create({
          data: {
            source: sourceName,
            externalId,
            rawMetadata: JSON.stringify(work.rawMetadata),
            workId: existing.id,
          },
        });
      }

      // Merge access locations
      for (const loc of work.accessLocations) {
        const hasLoc = existing.accessLocations.some(
          (el) => el.url === loc.url || (el.pdfUrl && el.pdfUrl === loc.pdfUrl)
        );
        if (!hasLoc) {
          await db.accessLocation.create({
            data: {
              workId: existing.id,
              source: loc.source,
              url: loc.url,
              pdfUrl: loc.pdfUrl,
              type: loc.type,
              isOpenAccess: loc.isOpenAccess,
              license: loc.license,
              version: loc.version,
            },
          });
        }
      }

      // Update basic fields if currently empty
      const updates: any = {};
      if (!existing.abstract && work.abstract) updates.abstract = work.abstract;
      if (!existing.description && work.description) updates.description = work.description;
      if (!existing.coverUrl && work.coverUrl) updates.coverUrl = work.coverUrl;
      if (!existing.subtitle && work.subtitle) updates.subtitle = work.subtitle;
      if (!existing.doi && work.doi) updates.doi = work.doi;
      if (!existing.isbn && work.isbn) updates.isbn = work.isbn;
      if (!existing.arxivId && work.arxivId) updates.arxivId = work.arxivId;
      if (!existing.pmid && work.pmid) updates.pmid = work.pmid;
      if (!existing.pmcid && work.pmcid) updates.pmcid = work.pmcid;
      if (work.citationCount !== undefined && work.citationCount !== null && work.citationCount > (existing.citationCount || 0)) {
        updates.citationCount = work.citationCount;
      }

      if (Object.keys(updates).length > 0) {
        return await db.work.update({
          where: { id: existing.id },
          data: updates,
          include: { authors: true, topics: true, categories: true, accessLocations: true },
        });
      }

      return existing;
    }

    // Work does not exist: create it
    
    // Resolve topics
    const topicsConnectOrCreate = await Promise.all(
      work.topics.map(async (name) => {
        const normalized = name.trim();
        return {
          where: { name: normalized },
          create: { name: normalized },
        };
      })
    );

    // Resolve categories
    const categoriesConnectOrCreate = await Promise.all(
      work.categories.map(async (name) => {
        const normalized = name.trim();
        return {
          where: { name: normalized },
          create: { name: normalized },
        };
      })
    );

    // Resolve authors
    const authorsConnectOrCreate = await Promise.all(
      work.authors.map(async (author) => {
        if (author.openAlexId) {
          return {
            where: { openAlexId: author.openAlexId },
            create: {
              name: author.name,
              openAlexId: author.openAlexId,
              orcid: author.orcid,
            },
          };
        }
        
        // Try fallback search by name if openAlexId is not available
        const existingAuthor = await db.author.findFirst({
          where: { name: author.name },
        });

        if (existingAuthor) {
          return {
            where: { id: existingAuthor.id },
            create: { name: author.name }, // Prisma requires this for connectOrCreate structure, but it links to ID
          };
        }

        return {
          where: { id: "new-author-placeholder-id" }, // Will trigger create because this won't exist
          create: {
            name: author.name,
            orcid: author.orcid,
          },
        };
      })
    );

    // Clean up author placeholders that might clash
    const resolvedAuthors = [];
    for (const authItem of authorsConnectOrCreate) {
      if (authItem.where.id === "new-author-placeholder-id") {
        // Create new author directly to get a clean ID
        const created = await db.author.create({
          data: {
            name: authItem.create.name,
            orcid: authItem.create.orcid,
          },
        });
        resolvedAuthors.push({ id: created.id });
      } else {
        resolvedAuthors.push(authItem);
      }
    }

    const createdWork = await db.work.create({
      data: {
        title: work.title,
        subtitle: work.subtitle,
        description: work.description,
        abstract: work.abstract,
        type: work.type,
        publicationDate: work.publicationDate,
        language: work.language,
        publisher: work.publisher,
        journal: work.journal,
        volume: work.volume,
        issue: work.issue,
        pages: work.pages,
        doi: work.doi,
        isbn: work.isbn,
        arxivId: work.arxivId,
        pmid: work.pmid,
        pmcid: work.pmcid,
        openAccess: work.openAccess,
        oaStatus: work.oaStatus,
        canonicalUrl: work.canonicalUrl,
        coverUrl: work.coverUrl,
        citationCount: work.citationCount || 0,
        authors: {
          connect: resolvedAuthors.map((a: any) => {
            if (a.id) return { id: a.id };
            return a.where;
          }),
        },
        topics: {
          connectOrCreate: topicsConnectOrCreate,
        },
        categories: {
          connectOrCreate: categoriesConnectOrCreate,
        },
        accessLocations: {
          create: work.accessLocations.map((loc) => ({
            source: loc.source,
            url: loc.url,
            pdfUrl: loc.pdfUrl,
            type: loc.type,
            isOpenAccess: loc.isOpenAccess,
            license: loc.license,
            version: loc.version,
          })),
        },
        sourceRecords: {
          create: {
            source: sourceName,
            externalId,
            rawMetadata: JSON.stringify(work.rawMetadata),
          },
        },
      },
      include: { authors: true, topics: true, categories: true, accessLocations: true },
    });

    return createdWork;
  } catch (error) {
    console.error("Ingestion failed for work:", work.title, error);
    throw error;
  }
}
