
import { getGroqClient, GROQ_MODEL } from "../config/groq.js";
import { httpError } from "../utils/http.js";

const CATEGORIES = [
  "Road Damage",
  "Waste Management",
  "Streetlight",
  "Waterlogging",
  "Drainage",
  "Public Safety",
  "Footpath & Accessibility",
  "Other"
];

const SEVERITIES = ["low", "medium", "high", "critical"];

function parseJson(text) {
  const cleaned = text.replace(/```json|```/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start < 0 || end < start) {
    throw httpError("AI returned an unreadable response. Please retry.", 502);
  }

  return JSON.parse(cleaned.slice(start, end + 1));
}

export async function analyzeCivicIssue({
  title,
  description,
  imageBuffer,
  mimeType
}) {
  const ai = getGroqClient();

  const prompt = `You are an assistant for a civic issue reporting platform in Bangladesh.

Analyze the citizen's report and any attached image.

Return ONLY valid JSON with these keys:
category (one of ${CATEGORIES.join(", ")}),
severity (one of ${SEVERITIES.join(", ")}),
summary (max 35 words),
recommendedAction (max 35 words),
safetyConcern (boolean),
confidence (number 0 to 1),
reasoning (max 45 words).

Base severity on visible or described public impact and immediate safety risk.
If information is insufficient, use medium severity and explain uncertainty.
Do not invent a government department or claim that an authority has been contacted.
Do not assume details that are not visible or described.

Title: ${title || "Not provided"}
Description: ${description || "Not provided"}`;

  const userContent = [{ type: "text", text: prompt }];

  if (imageBuffer) {
    const base64Image = imageBuffer.toString("base64");

    userContent.push({
      type: "image_url",
      image_url: {
        url: `data:${mimeType};base64,${base64Image}`
      }
    });
  }

  try {
    const response = await ai.chat.completions.create({
      model: GROQ_MODEL,
      messages: [
        {
          role: "user",
          content: userContent
        }
      ],
      temperature: 0.2,
      max_completion_tokens: 1024,
      response_format: { type: "json_object" }
    });

    const responseText = response.choices?.[0]?.message?.content;

    if (!responseText) {
      throw httpError("AI returned an empty response.", 502);
    }

    const parsed = parseJson(responseText);

    const category = CATEGORIES.includes(parsed.category)
      ? parsed.category
      : "Other";

    const severity = SEVERITIES.includes(
      String(parsed.severity).toLowerCase()
    )
      ? String(parsed.severity).toLowerCase()
      : "medium";

    return {
      category,
      severity,
      summary: String(parsed.summary || "AI analysis completed."),
      recommendedAction: String(
        parsed.recommendedAction ||
        "Review the report and verify the issue."
      ),
      safetyConcern: Boolean(parsed.safetyConcern),
      confidence: Math.min(
        1,
        Math.max(0, Number(parsed.confidence) || 0)
      ),
      reasoning: String(
        parsed.reasoning ||
        "AI assessment; human review is recommended."
      ),
      model: GROQ_MODEL
    };

  } catch (error) {
    if (error.status) throw error;

    console.error("Groq analysis error:", error.message);

    throw httpError(
      "Groq AI analysis is temporarily unavailable. Please try again later.",
      502
    );
  }
}