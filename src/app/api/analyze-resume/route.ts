import { NextResponse } from "next/server";
import { createOpenAIChatCompletion, defaultOpenAIModel } from "@/lib/openai-client";
import { adminDb } from "@/lib/firebase-admin";
import { canSendEmail } from "@/lib/email-usage";

type AnalyzeResumeBody = {
  resumeText: string;
  topic?: string;
  userId?: string;
  mode?: "single" | "batch";
  generateEmails?: boolean;
	excludeNames?: string[];
  filterText?: string;
};

type ResumeInfo = {
  emailTemplate?: string;
  subject?: string;
  body?: string;
  name?: string;
  email?: string;
  professorName?: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  professorUrl?: string;
  recipientType?: string;
  wordCount?: number;
};

type ProfessorInfo = {
      name: string; 
      title: string; 
      research: string; 
  university: string;
  email: string;
      url: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnalyzeResumeBody;

    if (!body?.resumeText) {
      return NextResponse.json({ 
        error: "Missing resume text", 
        details: "Please provide resumeText in the request body" 
      }, { status: 400 });
    }

    if (!body.resumeText.trim()) {
      return NextResponse.json({ 
        error: "Empty resume text", 
        details: "The resume text cannot be empty" 
      }, { status: 400 });
    }

    // Check email limit before generating professors (if userId is provided)
    if (body.userId) {
      const { allowed, remaining, limit, plan } = await canSendEmail(body.userId);
      
      if (!allowed) {
        return NextResponse.json(
          {
            error: "Email limit reached",
            details: `You've reached your ${plan} plan limit of ${limit === -1 ? "unlimited" : limit} emails. Please upgrade to continue.`,
            limitReached: true,
            plan,
            limit,
            remaining,
          },
          { status: 403 }
        );
      }
    }

    console.log("[analyze-resume] Starting GPT-5.1 based analysis");

    // Step 1: Extract keywords and user info from resume
    console.log("[analyze-resume] Step 1: Extracting keywords and user info");
    
    const extractPrompt = `Analyze this resume and extract:
1. The person's full name
2. Their email address
3. Key research areas, skills, and interests (extract 5-10 specific keywords/phrases that represent their expertise)

Return ONLY valid JSON with these fields:
{
  "name": "Full Name",
  "email": "email@example.com",
  "keywords": ["keyword1", "keyword2", "keyword3", ...]
}

Resume text:
${body.resumeText}`;

    const extractResult = await createOpenAIChatCompletion({
      model: defaultOpenAIModel,
      messages: [
        { role: "system", content: "You are a resume analysis assistant. Extract structured information from resumes in JSON format." },
        { role: "user", content: extractPrompt }
      ],
      maxTokens: 500,
      responseFormat: { type: "json_object" }
    });

    const extractText = extractResult.text?.trim();
    if (!extractText) {
      throw new Error("Failed to extract user info from resume");
    }

    let userInfo: { name: string; email: string; keywords: string[] };
    try {
      userInfo = JSON.parse(extractText);
    } catch {
      const jsonMatch = extractText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Could not parse user info JSON");
      }
      userInfo = JSON.parse(jsonMatch[0]);
    }

    if (!userInfo.keywords || !Array.isArray(userInfo.keywords) || userInfo.keywords.length === 0) {
      throw new Error("Failed to extract keywords from resume");
    }

    console.log("[analyze-resume] Extracted keywords:", userInfo.keywords);
    console.log("[analyze-resume] User name:", userInfo.name);

    // Step 2: Use GPT-5.1 to find relevant professor(s) based on keywords
    console.log("[analyze-resume] Step 2: Finding relevant professor using GPT-5.1");

    // Helper to normalize names for duplicate checking (handles variations like "Frank J. Doyle" vs "Frank J. Doyle III")
    const normalizeName = (name: string): string => {
      return name
        .toLowerCase()
        .replace(/\s+/g, " ")
        .replace(/\b(iii|ii|iv|jr|sr|ph\.?d\.?)\b/gi, "")
        .trim();
    };

    // Build exclusion lists from prior runs for this user to avoid duplicates
		const blockedNames = new Set<string>();
    const blockedEmails = new Set<string>();
    if (body.userId) {
      try {
        const prior = await adminDb
          .collection("users")
          .doc(body.userId)
          .collection("runs")
          .select("professorName", "professorEmail")
          .get();
        for (const doc of prior.docs) {
          const d: any = doc.data();
          if (d.professorName && typeof d.professorName === "string") {
            blockedNames.add(d.professorName);
            blockedNames.add(normalizeName(d.professorName)); // Also add normalized version
          }
          if (d.professorEmail && typeof d.professorEmail === "string") blockedEmails.add(d.professorEmail.toLowerCase());
        }
      } catch (e) {
        console.log("[analyze-resume] Could not load prior contacts for dedup:", e instanceof Error ? e.message : e);
      }
    }
		// Also exclude any names provided by the client (already shown in UI)
		
		if (Array.isArray(body.excludeNames)) {
			for (const n of body.excludeNames) {
				if (typeof n === "string" && n.trim()) {
					const normalized = normalizeName(n.trim());
					blockedNames.add(n.trim()); // Add exact name
					blockedNames.add(normalized); // Add normalized version
				}
			}
		}

    const exclusionsText = [
      blockedNames.size ? `NAMES TO AVOID: ${Array.from(blockedNames).join(", ")}` : "",
      blockedEmails.size ? `EMAILS TO AVOID: ${Array.from(blockedEmails).join(", ")}` : ""
    ]
      .filter(Boolean)
      .join("\n");

    const topicContext = body.topic ? `\n\nTARGET TOPIC/FOCUS: ${body.topic}` : '';
    
    // Enhanced filter context that emphasizes matching the filter AND being closest to resume
    const filterContext = body.filterText ? `\n\n🎯 CRITICAL FILTER REQUIREMENT: The user specifically wants to email: "${body.filterText}". 
    
PRIORITY RULES:
1. FIRST: Find professors/professionals that match the filter description (e.g., if filter is "UMD professors", find professors at University of Maryland; if "JP Morgan bankers", find professionals at JP Morgan)
2. SECOND: Among those matching the filter, prioritize professors whose research/work is CLOSEST to the student's resume keywords and interests
3. The filter is MANDATORY - only return professors/professionals that match the filter description
4. If the filter specifies an institution (like "UMD professors"), ALL professors must be from that institution
5. If the filter specifies a type (like "bankers"), ALL results must be that type

Examples:
- Filter: "UMD professors" → Find University of Maryland professors whose research aligns with the resume keywords
- Filter: "JP Morgan bankers" → Find JP Morgan professionals whose work aligns with the resume keywords
- Filter: "MIT computer science faculty" → Find MIT CS faculty whose research aligns with the resume keywords` : '';
    
    const isBatch = body.mode === "batch";

    const baseFindProfessorPrompt = `Based on these research keywords and interests from a student's resume, ${isBatch ? "identify TEN" : "identify ONE"} real professor${isBatch ? "s" : ""}/researcher${isBatch ? "s" : ""} who ${isBatch ? "would each" : "would"} be a good match for outreach.

STUDENT'S KEYWORDS/INTERESTS FROM RESUME:
${userInfo.keywords.join(", ")}${topicContext}${filterContext}

TASK:
Find ${isBatch ? "ten" : "one"} real professor${isBatch ? "s" : ""} ${body.filterText ? `that match the filter requirement above AND ` : ""}whose work aligns with these keywords. You should identify ${isBatch ? "for each" : ""}:
1. Full name (First Last)
2. Current title (e.g., "Professor of Computer Science, MIT" or "Associate Professor, Stanford University")
3. Their research focus (what they work on)
4. University/Institution
5. A brief qualifications summary (notable lab, center, awards, key projects)
6. Location (city/state or country)
7. A plausible professional email address (use common academic email patterns like firstname.lastname@university.edu or firstinitiallastname@university.edu)
8. Their faculty page URL (if you know of a real one, otherwise use a plausible format)

IMPORTANT:
- The professor must be REAL and their work must genuinely align with the keywords
- Use your knowledge of actual professors and researchers
- The email should follow standard academic email patterns
- If you cannot confidently identify a real professor, indicate this clearly
${exclusionsText ? `\nDO NOT RETURN any of these previously selected contacts: \n${exclusionsText}` : ""}

Return ONLY valid JSON in this structure:
{
  "professors": [
    {
      "name": "Professor Full Name",
      "title": "Title, University Name",
      "research": "What they research/work on",
      "university": "University Name",
      "qualifications": "One-line qualifications/recognition",
      "location": "City/State or Country",
      "email": "email@university.edu",
      "url": "https://university.edu/faculty/professor-name"
    }
  ]
}`;
    if (isBatch) {
      const maxFindAttempts = 3;
      const chosen: ProfessorInfo[] = [];
      const seenNames = new Set<string>();
      const seenEmails = new Set<string>();
      
      // Helper to check if a professor is a duplicate
      const isDuplicate = (prof: ProfessorInfo, existing: ProfessorInfo[]): boolean => {
        const profNormalized = normalizeName(prof.name);
        for (const existingProf of existing) {
          // Check exact name match
          if (prof.name.toLowerCase() === existingProf.name.toLowerCase()) return true;
          // Check normalized name match
          if (profNormalized === normalizeName(existingProf.name)) return true;
          // Check email match
          if (prof.email && existingProf.email && prof.email.toLowerCase() === existingProf.email.toLowerCase()) {
            return true;
          }
        }
        return false;
      };

      for (let attempt = 1; attempt <= maxFindAttempts && chosen.length < 10; attempt++) {
        const prompt = attempt === 1
          ? baseFindProfessorPrompt
          : `${baseFindProfessorPrompt}\n\nPreviously returned or blocked: ${Array.from(new Set([...
              Array.from(blockedNames), ...Array.from(seenNames)])).join(", ")}. Return new, unique professors only.`;

        const result = await createOpenAIChatCompletion({
          model: defaultOpenAIModel,
          messages: [
            { role: "system", content: "You are an academic research assistant. Identify real professors and researchers based on research keywords." },
            { role: "user", content: prompt }
          ],
          maxTokens: 2000
        });

        const raw = result.text?.trim() || "";
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (!jsonMatch) continue;
        let data: { professors?: ProfessorInfo[] } = {};
        try { data = JSON.parse(jsonMatch[0]); } catch { continue; }
        const list = Array.isArray(data.professors) ? data.professors : [];
        for (const p of list) {
          if (!p?.name || !p?.email) continue;
          const lowerEmail = String(p.email).toLowerCase();
          const normalizedName = normalizeName(p.name);
          
          // Check against blocked names (exact and normalized)
          if (blockedNames.has(p.name) || blockedNames.has(normalizedName) || blockedEmails.has(lowerEmail)) continue;
          
          // Check against seen names (exact and normalized)
          if (seenNames.has(p.name) || seenNames.has(normalizedName) || seenEmails.has(lowerEmail)) continue;
          
          // Use improved duplicate checking
          if (isDuplicate(p, chosen)) continue;
          
          seenNames.add(p.name);
          seenNames.add(normalizedName); // Also track normalized name
          seenEmails.add(lowerEmail);
          chosen.push(p);
          if (chosen.length === 10) break;
        }
      }

      if (chosen.length === 0) {
        return NextResponse.json({ error: "No unique professors found", details: "Try adjusting your topic or resume." }, { status: 404 });
      }

      console.log(`[analyze-resume] ✅ Batch found ${chosen.length} professors`);
      return NextResponse.json({ success: true, professors: chosen });
    }

    // Single mode (backward compatible)
    let professorInfo: ProfessorInfo | null = null;
    {
      const maxFindAttempts = 3;
      const triedNames = new Set<string>();
      for (let attempt = 1; attempt <= maxFindAttempts; attempt++) {
        const prompt = attempt === 1
          ? baseFindProfessorPrompt
          : `${baseFindProfessorPrompt}\n\nThe previous choice was already used (${Array.from(triedNames).join(", ")}). Pick a different professor that is not in the exclusion lists.`;

        const professorResult = await createOpenAIChatCompletion({
          model: defaultOpenAIModel,
          messages: [
            { role: "system", content: "You are an academic research assistant. Identify real professors and researchers based on research keywords." },
            { role: "user", content: prompt }
          ],
          maxTokens: 800
        });

        const professorText = professorResult.text?.trim();
        if (!professorText) continue;

        let parsedObj: any;
        try { parsedObj = JSON.parse(professorText); } catch {
          const jsonMatch = professorText.match(/\{[\s\S]*\}/);
          if (!jsonMatch) continue;
          parsedObj = JSON.parse(jsonMatch[0]);
        }

        // Accept both {name,...} or {professors:[...]}
        const candidate: ProfessorInfo | undefined = parsedObj?.name ? parsedObj as ProfessorInfo : (Array.isArray(parsedObj?.professors) ? parsedObj.professors[0] : undefined);
        if (!candidate?.name || !candidate?.email) continue;
        const lowerEmail = String(candidate.email).toLowerCase();
        const duplicate = blockedNames.has(candidate.name) || blockedEmails.has(lowerEmail) || triedNames.has(candidate.name);
        if (duplicate) { triedNames.add(candidate.name); continue; }
        professorInfo = candidate;
        break;
      }
    }

    if (!professorInfo) {
      throw new Error("Failed to find non-duplicate professor");
    }

    console.log("[analyze-resume] Found professor:", professorInfo.name);
    console.log("[analyze-resume] Professor email:", professorInfo.email);

    // Step 3: Generate personalized email
    console.log("[analyze-resume] Step 3: Generating personalized email");

    const emailPrompt = `You are writing a professional outreach email from a student to a professor.

STUDENT INFORMATION:
Name: ${userInfo.name}
Email: ${userInfo.email}
Research Interests/Keywords: ${userInfo.keywords.join(", ")}
${body.topic ? `Target Topic: ${body.topic}` : ''}

PROFESSOR INFORMATION:
Name: ${professorInfo.name}
Title: ${professorInfo.title}
Research Focus: ${professorInfo.research}
University: ${professorInfo.university}

TASK:
Create a personalized outreach email that:
1. Introduces the student and their background
2. References specific aspects of the professor's work that align with the student's interests
3. Shows genuine understanding of the professor's research
4. Makes a clear, low-pressure ask (e.g., brief conversation, research opportunities)
5. Is 110-150 words total (2 tight paragraphs, 5-6 sentences)
6. Has a professional but warm tone
7. Is written in first person

Return ONLY valid JSON with these fields:
{
  "subject": "Email subject line (without 'Subject:' prefix)",
  "body": "Complete email body with greeting, paragraphs, closing, and signature",
  "name": "${userInfo.name}",
  "email": "${userInfo.email}",
  "professorName": "${professorInfo.name}",
  "professorTitle": "${professorInfo.title}",
  "professorResearch": "${professorInfo.research}",
  "professorEmail": "${professorInfo.email}",
  "professorUrl": "${professorInfo.url}"
}

The email body should be complete and ready to send.`;

    const emailResult = await createOpenAIChatCompletion({
      model: defaultOpenAIModel,
      messages: [
        { role: "system", content: "You are an expert at writing professional academic outreach emails. Create personalized, compelling emails that show genuine interest and research." },
        { role: "user", content: emailPrompt }
      ],
      maxTokens: 2000,
      responseFormat: { type: "json_object" }
    });

    const emailText = emailResult.text?.trim();
    if (!emailText) {
      throw new Error("Failed to generate email");
    }

    let parsed: ResumeInfo;
    try {
      parsed = JSON.parse(emailText);
    } catch {
      const jsonMatch = emailText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error("Could not parse email JSON");
      }
      parsed = JSON.parse(jsonMatch[0]);
    }

    // Ensure all fields are populated
    if (!parsed.subject || !parsed.body) {
      throw new Error("Incomplete email generation");
    }

    // Add emailTemplate and word count
      parsed.emailTemplate = `Subject: ${parsed.subject}\n\n${parsed.body}`;
      const bodyWords = parsed.body.split(/\s+/).filter(w => w.length > 0);
      parsed.wordCount = bodyWords.length;
    parsed.recipientType = "academic_outreach";

    console.log("[analyze-resume] ✅ Email generated successfully");
    console.log("[analyze-resume] Subject:", parsed.subject);
    console.log("[analyze-resume] Word count:", parsed.wordCount);

    return NextResponse.json({ success: true, info: parsed });
  } catch (error) {
    console.error("[analyze-resume] Failed to analyze resume:", error);
    
    let errorMessage = "Failed to analyze resume";
    let errorDetails = "An unexpected error occurred while analyzing your resume.";
    
    if (error instanceof Error) {
      errorDetails = error.message;
      
      if (error.message.includes("API key") || error.message.includes("OpenAI")) {
        errorMessage = "API configuration error";
        errorDetails = "The OpenAI API key is invalid or not properly configured.";
      }
    }
    
    return NextResponse.json({ 
      error: errorMessage, 
      details: errorDetails
    }, { status: 500 });
  }
}
