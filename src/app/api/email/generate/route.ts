import { NextResponse } from "next/server";
import { createOpenAIChatCompletion, defaultOpenAIModel } from "@/lib/openai-client";
import { canSendEmail, incrementEmailUsage } from "@/lib/email-usage";

type GenerateEmailBody = {
	userId?: string;
	resumeText: string;
	professor: {
		name: string;
		title?: string;
		research?: string;
		university?: string;
		email?: string;
		url?: string;
		qualifications?: string;
		location?: string;
	};
	topic?: string;
};

export async function POST(request: Request) {
	try {
		const body = (await request.json()) as GenerateEmailBody;

		if (!body?.resumeText || !body.professor?.name) {
			return NextResponse.json(
				{ error: "Missing fields", details: "resumeText and professor are required" },
				{ status: 400 }
			);
		}

		// Check email limit if userId is provided
		if (body.userId) {
			const { allowed, remaining, limit, plan } = await canSendEmail(body.userId);
			
			if (!allowed) {
				return NextResponse.json(
					{
						error: "Email limit reached",
						details: `You've reached your ${plan} plan limit of ${limit} emails this month. Please upgrade to continue.`,
						limitReached: true,
						plan,
						limit,
					},
					{ status: 403 }
				);
			}
		}

		const p = body.professor;

		const emailPrompt = `You are writing a professional outreach email from a student to a professor.

STUDENT RESUME (extract relevant details and refer to concrete skills/projects):
${body.resumeText}

PROFESSOR INFORMATION:
Name: ${p.name}
Title: ${p.title || ""}
Research Focus: ${p.research || ""}
University: ${p.university || ""}
Qualifications: ${p.qualifications || ""}
Location: ${p.location || ""}
Faculty URL: ${p.url || ""}

TASK:
Create a highly personalized outreach email that:
1. Introduces the student and their background with 1 concrete accomplishment/skill from the resume
2. References one specific facet of the professor's work (from the profile information above)
3. Is 110-150 words total (2 tight paragraphs, 5-6 sentences)
4. Uses a professional, warm tone
5. Makes a clear, low-pressure ask for a brief conversation

Return ONLY valid JSON with these fields:
{
	"subject": "Email subject line (no 'Subject:' prefix)",
	"body": "Complete email body with greeting, paragraphs, closing, signature",
	"professorName": "${p.name}",
	"professorTitle": "${p.title || ""}",
	"professorResearch": "${(p.research || "").toString()}",
	"professorEmail": "${p.email || ""}",
	"professorUrl": "${p.url || ""}"
}`;

		const completion = await createOpenAIChatCompletion({
			model: defaultOpenAIModel,
			messages: [
				{ role: "system", content: "You are an expert at writing concise, personalized academic outreach emails." },
				{ role: "user", content: emailPrompt }
			],
			maxTokens: 1800
		});

		const text = completion.text?.trim() || "";
		const jsonMatch = text.match(/\{[\s\S]*\}/);
		if (!jsonMatch) {
			return NextResponse.json({ error: "Parse error", details: "Could not parse email JSON" }, { status: 500 });
		}

		const parsed = JSON.parse(jsonMatch[0]);
		if (!parsed?.subject || !parsed?.body) {
			return NextResponse.json({ error: "Incomplete", details: "Model did not return subject/body" }, { status: 500 });
		}

		// Increment email usage after successful generation
		if (body.userId) {
			await incrementEmailUsage(body.userId);
		}

		return NextResponse.json({ success: true, email: parsed });
	} catch (error) {
		console.error("[email/generate] Failed:", error);
		return NextResponse.json(
			{ error: "Failed to generate email", details: error instanceof Error ? error.message : "Unknown error" },
			{ status: 500 }
		);
	}
}


