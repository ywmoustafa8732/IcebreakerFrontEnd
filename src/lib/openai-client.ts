import OpenAI from "openai";

const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

if (!apiKey) {
  console.warn("OPENAI_API_KEY is not set. OpenAI features will be disabled.");
}

export const openai = apiKey ? new OpenAI({ apiKey }) : undefined;

type Candidate = {
  name?: string;
  email?: string;
  phone?: string;
  skills?: string[];
  experience?: unknown;
  education?: unknown;
  summary?: string;
};

export async function parseResume(resumeText: string): Promise<Candidate> {
  if (!openai) {
    throw new Error("OpenAI client not configured");
  }

  const prompt = `Parse this academic resume into JSON with fields name, email, phone, skills (array), experience (array), education (array), summary. Resume: ${resumeText}`;

  const completion = await openai.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.1,
    response_format: { type: "json_object" } as any
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  try {
    return JSON.parse(content);
  } catch (error) {
    console.error("Failed to parse resume JSON", error);
    return {};
  }
}

export async function generateEmailDraft(options: {
  candidate: { name: string; expertise: string; institution?: string };
  program: { name: string; focus: string };
  sender: { name: string; role: string };
  tone?: "formal" | "friendly";
}) {
  if (!openai) {
    throw new Error("OpenAI client not configured");
  }

  const { candidate, program, sender, tone = "formal" } = options;
  const prompt = `Compose a ${tone} academic outreach email for ${sender.name} (${sender.role}) at ${program.name} focused on ${program.focus}. Recipient: ${candidate.name}, expertise ${candidate.expertise}${candidate.institution ? `, currently at ${candidate.institution}` : ""}. Include intro, tailored value statement, next step, professional closing.`;

  const completion = await openai.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
    max_tokens: 600
  });

  return completion.choices[0]?.message?.content ?? "";
}
