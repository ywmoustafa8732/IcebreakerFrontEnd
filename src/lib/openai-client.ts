import OpenAI from "openai";

// Support both OPENAI_API_KEY (current standard) and OPEN_AI_API_KEY (legacy naming)
const apiKey = process.env.OPENAI_API_KEY ?? process.env.OPEN_AI_API_KEY;
const resolvedModel =
  process.env.OPENAI_MODEL ??
  process.env.OPEN_AI_MODEL ??
  "gpt-5.1";

if (!apiKey) {
  console.warn("OPENAI_API_KEY (or OPEN_AI_API_KEY) is not set. OpenAI features will be disabled.");
}

export const openai = apiKey ? new OpenAI({ apiKey }) : undefined;
export const defaultOpenAIModel = resolvedModel;

const RESPONSES_MODEL_PATTERN = /^(gpt-5|gpt-4\.1|gpt-5\.1|o[0-9]|o\d|o-mini|omni)/i;

type MessageContent =
  | string
  | Array<{
      type: "text" | "input_text" | "output_text";
      text: string;
    }>;

export type ChatMessageInput = {
  role: "system" | "user" | "assistant";
  content: MessageContent;
};

type ChatCompletionOptions = {
  model?: string;
  messages: ChatMessageInput[];
  temperature?: number;
  maxTokens?: number;
  responseFormat?: { type: string };
};

function isResponsesModel(model: string): boolean {
  return RESPONSES_MODEL_PATTERN.test(model);
}

function normalizeContentToResponses(content: MessageContent) {
  if (Array.isArray(content)) {
    return content.map((item) => {
      if (item.type === "input_text" || item.type === "output_text") {
        return item;
      }
      return { type: "input_text", text: item.text };
    });
  }
  return [{ type: "input_text", text: content }];
}

function normalizeContentToString(content: MessageContent) {
  if (Array.isArray(content)) {
    return content.map((item) => item.text).join("\n\n");
  }
  return content;
}

export async function createOpenAIChatCompletion(options: ChatCompletionOptions) {
  if (!openai) {
    throw new Error("OpenAI client not configured");
  }

  const model = options.model ?? defaultOpenAIModel;
  const temperature = options.temperature;
  const maxTokens = options.maxTokens;
  const responseFormat = options.responseFormat;

  if (isResponsesModel(model)) {
    const responsePayload: any = {
      model,
      max_output_tokens: maxTokens,
      input: options.messages.map((message) => ({
        role: message.role,
        content: normalizeContentToResponses(message.content)
      }))
    };

    // Do not send temperature for Responses API (gpt-5.x); omit to avoid 400s

    const response = await openai.responses.create(responsePayload);

    const text =
      (response.output_text ?? "") ||
      response.output
        ?.flatMap((item: any) =>
          item.content?.map((contentItem: any) =>
            contentItem.type === "output_text" ? contentItem.text : contentItem?.text?.value ?? ""
          ) ?? []
        )
        .join("")
        .trim() ||
      "";

    return { text, raw: response };
  }

  const payload: Record<string, unknown> = {
    model,
    messages: options.messages.map((message) => ({
      role: message.role,
      content: normalizeContentToString(message.content)
    })),
    temperature
  };

  if (typeof maxTokens === "number") {
    payload.max_tokens = maxTokens;
  }

  if (responseFormat) {
    payload.response_format = responseFormat;
  }

  const completion = await openai.chat.completions.create(payload as any);
  const text = completion.choices[0]?.message?.content ?? "";

  return { text, raw: completion };
}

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
  const prompt = `Parse this academic resume into JSON with fields name, email, phone, skills (array), experience (array), education (array), summary. Resume: ${resumeText}`;

  const completion = await createOpenAIChatCompletion({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.1,
    maxTokens: 800,
    responseFormat: { type: "json_object" } as any,
    model: resolvedModel
  });

  const content = completion.text || "{}";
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
  const { candidate, program, sender, tone = "formal" } = options;
  const prompt = `Compose a ${tone} academic outreach email for ${sender.name} (${sender.role}) at ${program.name} focused on ${program.focus}. Recipient: ${candidate.name}, expertise ${candidate.expertise}${candidate.institution ? `, currently at ${candidate.institution}` : ""}. Include intro, tailored value statement, next step, professional closing.`;

  const completion = await createOpenAIChatCompletion({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
    maxTokens: 600,
    model: resolvedModel
  });

  return completion.text ?? "";
}
