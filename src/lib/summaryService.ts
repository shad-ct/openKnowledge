import { db } from "./db";

export interface AISummary {
  shortSummary: string;
  simpleExplanation: string;
  keyIdeas: string[];
  whyItMatters: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  prerequisites: string[];
}

// Deterministic high-quality fallback generator when AI is offline
function generateFallbackSummary(title: string, abstract: string | null, type: string, topics: string[]): AISummary {
  const cleanAbstract = abstract || "No abstract available.";
  const shortSummary = cleanAbstract.length > 200 
    ? cleanAbstract.substring(0, 197) + "..." 
    : cleanAbstract;

  // Derive difficulty from type
  let difficulty: "Beginner" | "Intermediate" | "Advanced" = "Intermediate";
  if (type === "LITERATURE" || type === "BOOK") {
    difficulty = "Beginner";
  } else if (type === "DISSERTATION" || type === "THESIS") {
    difficulty = "Advanced";
  }

  // Derive prerequisites from topics
  const prerequisites = topics.length > 0 ? topics.slice(0, 2) : ["General Reading"];

  return {
    shortSummary,
    simpleExplanation: `This ${type.toLowerCase()} explores concepts related to ${topics.join(", ") || "various ideas"}. It discusses the main frameworks and findings presented in the work.`,
    keyIdeas: [
      `Explores foundational concepts in ${topics[0] || "its field"}.`,
      `Analyzes the relationship between key variables and theories.`,
      `Provides reference material and context for further study.`
    ],
    whyItMatters: `It is a notable contribution to the study of ${topics.join(" & ") || "this subject"}, helping readers bridge conceptual gaps.`,
    difficulty,
    prerequisites
  };
}

export class SummaryService {
  /**
   * Lazily gets or generates an AI summary for a work and caches it in the database.
   */
  static async getSummary(workId: string): Promise<AISummary> {
    const work = await db.work.findUnique({
      where: { id: workId },
      include: { topics: true },
    });

    if (!work) {
      throw new Error(`Work not found: ${workId}`);
    }

    // Check if summary is already cached
    if (work.aiSummary) {
      try {
        return JSON.parse(work.aiSummary) as AISummary;
      } catch {
        // parsing failed, regenerate
      }
    }

    const topicsList = work.topics.map(t => t.name);
    let summary: AISummary;

    const apiKey = process.env.AI_API_KEY;
    if (apiKey) {
      try {
        const prompt = `
You are an expert academic librarian. Analyze the following work:
Title: "${work.title}"
Abstract/Description: "${work.abstract || work.description || ''}"
Type: "${work.type}"
Topics: ${topicsList.join(", ")}

Generate a structured summary in JSON format. Return ONLY a valid JSON object matching this schema:
{
  "shortSummary": "A concise 1-2 sentence overview of the work's main thesis.",
  "simpleExplanation": "An easy-to-understand, intuitive explanation of the work (explain like I am 12).",
  "keyIdeas": ["Key takeaway bullet point 1", "Key takeaway bullet point 2", "Key takeaway bullet point 3"],
  "whyItMatters": "A paragraph explaining the significance, historical context, or real-world application of this work.",
  "difficulty": "Beginner" or "Intermediate" or "Advanced",
  "prerequisites": ["Prerequisite field or subject 1", "Prerequisite field or subject 2"]
}
`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (response.ok) {
          const resData = await response.json();
          const jsonText = resData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (jsonText) {
            summary = JSON.parse(jsonText.trim()) as AISummary;
          } else {
            throw new Error("Empty response from Gemini API");
          }
        } else {
          throw new Error(`Gemini API returned status ${response.status}`);
        }
      } catch (err) {
        console.error("AI Summary generation failed, using fallback:", err);
        summary = generateFallbackSummary(work.title, work.abstract, work.type, topicsList);
      }
    } else {
      summary = generateFallbackSummary(work.title, work.abstract, work.type, topicsList);
    }

    // Cache the summary in the database
    await db.work.update({
      where: { id: workId },
      data: {
        aiSummary: JSON.stringify(summary),
      },
    });

    return summary;
  }
}
