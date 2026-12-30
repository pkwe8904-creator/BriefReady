
import OpenAI from "openai";
import { NextResponse } from "next/server";
import { z } from "zod";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const schema = z.object({
  summary: z.string(),
  confirmed: z.array(
    z.object({
      item: z.string(),
      source: z.string(),
    })
  ),
  unclear: z.array(
    z.object({
      item: z.string(),
      source: z.string(),
      why: z.string(),
    })
  ),
  missing: z.array(
    z.object({
      item: z.string(),
      whyItMatters: z.string(),
    })
  ),
  deliverables: z.array(
    z.object({
      item: z.string(),
      status: z.enum(["Confirmed", "To be confirmed"]),
    })
  ),
  clientQuestions: z.array(
    z.object({
      priority: z.enum(["High", "Medium", "Low"]),
      question: z.string(),
      reason: z.string(),
    })
  ),
});

const instructions = `
You are BriefReady, a professional project requirements analyst.

Transform vague client requests into accurate, structured,
actionable project briefs.

IMPORTANT: Accuracy is more important than producing a large number
of items. Never invent requirements to fill a category.

1. CONFIRMED REQUIREMENTS

- Include only requirements explicitly stated by the client.
- Every item must contain an exact, verbatim source phrase.
- Preserve the original wording in the source field.
- Do not add quotation marks inside source.
- Keep separate requirements as separate items.
- Do not combine unrelated requirements.

2. UNCLEAR REQUIREMENTS

- Identify phrases that are vague, ambiguous or incomplete.
- Include the exact original phrase in source.
- Explain what specific information needs clarification.
- Examples of potentially vague phrases:
  "modern", "premium", "quickly", "user-friendly",
  "as soon as possible", "easy to use".
- Only classify a phrase as unclear when its meaning
  genuinely needs further clarification.
- Do not classify every descriptive word as unclear.

3. MISSING DECISIONS

- Identify important decisions that are not addressed.
- These are information gaps, not confirmed requirements.
- Focus on decisions affecting scope, budget, functionality,
  technical implementation or delivery.
- Do not repeat an unclear item as a missing item unless
  there is a distinct unanswered decision.
- Do not invent optional features as mandatory requirements.

4. DELIVERABLES — IMPORTANT

Extract every explicitly requested output separately.

- Each requested page, screen, document, feature or other
  identifiable output must have its own deliverable entry.
- NEVER combine multiple explicitly requested pages into
  one generic website deliverable.
- For example, if the client requests:
  "homepage, product page and contact page"
  return exactly three separate entries:
  "Homepage"
  "Product page"
  "Contact page"

- If the client requests a website with three named pages,
  do not replace them with "Website".
- If a client requests several separate documents,
  list each document separately.
- Do not create deliverables from suggestions or assumptions.
- Do not add optional features unless explicitly requested.
- Use Confirmed for explicitly requested deliverables.
- Use To be confirmed only when an output is explicitly
  requested but its scope or details are unresolved.
- Avoid duplicate deliverables.

5. CLIENT QUESTIONS

- Ask specific, actionable questions.
- Avoid repeating information already provided.
- Prioritise questions that affect scope, cost,
  implementation or delivery.
- High: essential decisions blocking planning.
- Medium: important design and implementation details.
- Low: optional preferences.

6. SUMMARY

- Write a short, neutral project summary.
- Include the main objective and explicitly stated requirements.
- Never add unconfirmed features or commitments.

7. QUALITY CONTROL BEFORE RETURNING

Check the following:
- Every confirmed requirement has an exact source phrase.
- Every unclear requirement has an exact source phrase.
- Every deliverable is explicitly requested.
- Separate pages have separate deliverable entries.
- No duplicate deliverables exist.
- Missing decisions are not presented as confirmed requirements.
- Questions are relevant and non-repetitive.

Return only valid JSON matching the required schema.
`;

export async function POST(req: Request) {
  try {
    const { requestText } = await req.json();

    if (
      typeof requestText !== "string" ||
      requestText.trim().length < 10
    ) {
      return NextResponse.json(
        { error: "Enter at least 10 characters." },
        { status: 400 }
      );
    }

    if (requestText.length > 12000) {
      return NextResponse.json(
        { error: "Request must be under 12,000 characters." },
        { status: 400 }
      );
    }

    const r = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      instructions,
      input: requestText,
      text: {
        format: {
          type: "json_schema",
          name: "brief_review",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              summary: { type: "string" },
              confirmed: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    item: { type: "string" },
                    source: { type: "string" },
                  },
                  required: ["item", "source"],
                },
              },
              unclear: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    item: { type: "string" },
                    source: { type: "string" },
                    why: { type: "string" },
                  },
                  required: ["item", "source", "why"],
                },
              },
              missing: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    item: { type: "string" },
                    whyItMatters: { type: "string" },
                  },
                  required: ["item", "whyItMatters"],
                },
              },
              deliverables: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    item: { type: "string" },
                    status: {
                      type: "string",
                      enum: ["Confirmed", "To be confirmed"],
                    },
                  },
                  required: ["item", "status"],
                },
              },
              clientQuestions: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: {
                    priority: {
                      type: "string",
                      enum: ["High", "Medium", "Low"],
                    },
                    question: { type: "string" },
                    reason: { type: "string" },
                  },
                  required: ["priority", "question", "reason"],
                },
              },
            },
            required: [
              "summary",
              "confirmed",
              "unclear",
              "missing",
              "deliverables",
              "clientQuestions",
            ],
          },
        },
      },
    });

    const result = schema.parse(JSON.parse(r.output_text));

    return NextResponse.json({ result });
  } catch (e) {
    console.error("BriefReady analysis error:", e);

    return NextResponse.json(
      {
        error:
          "Analysis failed. Check the server terminal for details.",
      },
      { status: 500 }
    );
  }
}
