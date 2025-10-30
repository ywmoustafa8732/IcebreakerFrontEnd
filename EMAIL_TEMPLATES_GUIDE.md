# 📧 Dynamic Email Templates System

## Overview

IceBreaker now features an intelligent email templating system that automatically detects the recipient type and generates highly personalized, concise outreach emails (110-150 words).

---

## 🎯 Template Types

### 1. **Academic Outreach** (`academic_outreach`)
**For:** Professors, researchers, faculty, PhD students, postdocs

**Keywords:** professor, researcher, academic, faculty, phd, university, research, lab, postdoc, lecturer

**Style:** Formal yet warm, research-focused

**Example greeting:** "Dear Professor [Last Name]"

---

### 2. **Finance Outreach** (`finance_outreach`)
**For:** Investment bankers, PE/VC analysts, finance professionals

**Keywords:** bank, banker, investment, finance, private equity, PE, venture capital, VC, analyst, goldman, morgan, trading

**Style:** Professional, deal-focused, metrics-oriented

**Example greeting:** "Dear [Last Name]"

---

### 3. **Tech Outreach** (`tech_outreach`)
**For:** Software engineers, founders, tech recruiters, CTOs

**Keywords:** engineer, software, developer, engineering, tech, cto, technical, programmer, coding, startup, founder, product manager

**Style:** Casual yet professional, solution-focused

**Example greeting:** "Hi [First Name]"

---

### 4. **Investor Outreach** (`investor_outreach`)
**For:** Startup investors, accelerators, VCs, angel investors

**Keywords:** investor, vc, venture, accelerator, fund, angel, partner, capital, investing, thesis, portfolio, startup

**Style:** Strategic, thesis-focused, collaborative

**Example greeting:** "Dear [First Name]"

---

### 5. **Corporate Outreach** (`corporate_outreach`)
**For:** Corporate executives, partnership leads, product operations

**Keywords:** executive, director, manager, operations, partnerships, product, strategy, corporate, vp, head of, chief

**Style:** Strategic, systems-thinking focused

**Example greeting:** "Hi [First Name]"

---

### 6. **Nonprofit Outreach** (`nonprofit_outreach`)
**For:** Nonprofit leaders, NGO directors, policy experts

**Keywords:** nonprofit, ngo, foundation, policy, social, impact, charity, humanitarian, advocacy, community

**Style:** Impact-focused, empathetic, mission-driven

**Example greeting:** "Dear [First Name]"

---

### 7. **Biotech Outreach** (`biotech_outreach`)
**For:** Medical researchers, clinicians, biotech professionals

**Keywords:** medical, biotech, clinician, doctor, dr., md, biology, pharmaceutical, clinical, healthcare, medicine

**Style:** Research-focused, clinical precision

**Example greeting:** "Dear Dr. [Last Name]"

---

## 🔧 How It Works

### 1. **Automatic Detection**

When a resume is uploaded and analyzed:

```typescript
// The system automatically detects recipient type from:
const recipientType = detectRecipientType({
  title: "Assistant Professor of Computer Science",
  research: "Machine Learning and Natural Language Processing",
  name: "Dr. Jane Smith",
  url: "https://cs.stanford.edu/~jsmith"
});
// Returns: 'academic_outreach'
```

### 2. **Template Selection**

Based on detection, the appropriate template is loaded with specific guidance for Claude AI:

```typescript
const templateGuidance = generateTemplateGuidance(recipientType);
// Provides Claude with structure, tone, and style guidance
```

### 3. **Dynamic Generation**

Claude AI generates a personalized email following:
- ✅ Template structure
- ✅ 110-150 word limit
- ✅ Specific tone and style
- ✅ Authentic connections between recipient's work and student's background

### 4. **Quality Metrics**

Each generated email includes:
- **Recipient Type Badge:** Shows which template was used
- **Word Count:** Displays actual word count (target: 110-150)
- **Validation:** Ensures proper structure and completeness

---

## 📝 Template Structure

All templates follow this pattern:

```
[GREETING]
Dear [Title] [Name] / Hi [Name],

[PARAGRAPH 1: Introduction + Connection]
- Student's name and background
- Specific interest in recipient's work
- Authentic connection to their research/projects

[PARAGRAPH 2: Experience + Ask]
- Relevant skills/projects from resume
- How student can contribute
- Low-pressure call to action

[CLOSING]
Best regards,
[Student Name]
```

---

## 🎨 Template Characteristics

### Length
- **Target:** 110-150 words
- **Structure:** 2 paragraphs, 5-6 sentences
- **Rationale:** Busy professionals need concise, scannable emails

### Tone
- ✅ **Warm** - Genuine interest and enthusiasm
- ✅ **Professional** - Appropriate formality
- ✅ **Human** - Natural language, first person
- ❌ **NOT Corporate** - Avoid jargon and buzzwords
- ❌ **NOT Robotic** - No template-like language
- ❌ **NOT Generic** - Always specific and personalized

### Specificity
- Reference actual projects from **both** parties
- Make authentic connections between their work and your background
- Use concrete examples, not vague statements
- Mention specific research areas, products, or initiatives

---

## 🚀 Usage in the App

### For Users:

1. **Upload Resume** → Go to `/new`
2. **Specify Target** (optional):
   - Target Institution: "Stanford University"
   - Professor Name: "Jane Smith"
3. **AI Detection** → System automatically detects recipient type
4. **Email Generation** → Receives personalized email with:
   - 📧 Subject line
   - 📝 Body (110-150 words)
   - 🏷️ Recipient type badge
   - 📊 Word count
5. **Review & Send** → Edit if needed, then send via Gmail

### Visual Indicators:

```
┌─────────────────────────────────────────────┐
│ 📧 Generated Email Template                 │
│ [Academic Outreach] [142 words]             │
├─────────────────────────────────────────────┤
│ Subject: Research Collaboration in ML       │
│                                             │
│ Dear Professor Smith,                       │
│                                             │
│ I'm Alex Chen, a Computer Science student..│
│ ...                                         │
└─────────────────────────────────────────────┘
```

---

## 🔍 Detection Algorithm

The system checks recipient data against keyword lists:

1. **Priority:** First match wins
2. **Source Data:**
   - Title: "Assistant Professor"
   - Research: "Machine Learning"
   - Name: "Dr. Jane Smith"
   - URL: "https://cs.stanford.edu"

3. **Keyword Matching:**
   - Searches all data (case-insensitive)
   - Returns first template with matching keyword
   - Default: `academic_outreach` if no match

---

## 🧪 Example Outputs

### Academic Outreach
```
Subject: Research Opportunity in Natural Language Processing

Dear Professor Smith,

I'm Alex Chen, a Computer Science student at Berkeley, and I've been 
genuinely inspired by your work on transformer architectures. Your 
recent paper on attention mechanisms caught my attention because it 
connects closely with my project on sentiment analysis. I admire how 
your approach bridges theory and application.

I've worked on neural network optimization that strengthened my 
foundation in deep learning, and I'm eager to apply those skills to 
support your research. If you have smaller analyses or experimental 
tasks that need attention, I'd be thrilled to contribute. Would you 
have time for a brief conversation this week?

Best regards,
Alex Chen
```
**Word count:** 132 words ✅

---

### Tech Outreach
```
Subject: Contributing to [Product] Development

Hi Jordan,

I'm Alex Chen, a CS student at Berkeley, and I've been impressed by 
your work on microservices at Stripe. The way your team solved the 
distributed transaction challenge resonated with me — it's similar 
to the problem I tackled in my distributed systems project. I admire 
the focus on scalable, clean engineering solutions.

Through projects involving Go and Kubernetes, I've developed a strong 
interest in backend systems. I'd love to learn how your team approaches 
architectural trade-offs, and to see whether I might contribute to 
smaller dev tasks or open-source efforts. Would you be open to a quick 
chat soon?

Best regards,
Alex Chen
```
**Word count:** 128 words ✅

---

## 📊 Success Metrics

Good emails should have:
- ✅ 110-150 words (concise)
- ✅ Specific references to recipient's work
- ✅ Authentic connections to student's background
- ✅ Clear, low-pressure ask
- ✅ Professional yet warm tone
- ✅ No generic or template language

---

## 🛠️ Customization

### For Developers:

To add a new template type:

1. **Add to `src/lib/email-templates.ts`:**
```typescript
export const EMAIL_TEMPLATES: Record<RecipientType, EmailTemplate> = {
  // ... existing templates
  
  new_category_outreach: {
    name: 'new_category_outreach',
    keywords: ['keyword1', 'keyword2', 'keyword3'],
    description: 'For [target audience]',
    template: `[Your template structure here]`,
    placeholders: ['placeholder1', 'placeholder2']
  }
};
```

2. **Update Type:**
```typescript
export type RecipientType = 
  | 'academic_outreach'
  | 'finance_outreach'
  // ... existing types
  | 'new_category_outreach'; // Add new type
```

3. **Test:** Upload resume targeting your new category

---

## 🎯 Best Practices

### For Email Recipients:

✅ **DO:**
- Reference specific papers, projects, or work
- Show genuine understanding of their research/work
- Connect your background authentically
- Keep it brief and scannable
- End with clear, low-pressure ask

❌ **DON'T:**
- Use generic praise ("I admire your work")
- Copy-paste obvious templates
- Write 500-word essays
- Make vague statements
- Use corporate jargon or buzzwords

---

## 📈 Performance Tips

### Improving Email Quality:

1. **Better Resume Data:**
   - Include specific projects with details
   - Mention concrete skills and tools
   - List achievements with metrics

2. **Better Recipient Data:**
   - System finds better matches with institution filtering
   - Manual professor search gets more specific results

3. **Iterative Refinement:**
   - Use "Generate New" to try different angles
   - Edit generated emails to add personal touches
   - Track which emails get responses

---

## 🔐 Privacy & Ethics

- Templates guide AI but don't store personal data
- Each email is uniquely generated per request
- No email content is cached or stored by template system
- Students can review and edit before sending

---

## 📚 Technical Details

**Location:** `/src/lib/email-templates.ts`

**Used by:** `/src/app/api/analyze-resume/route.ts`

**Integration:** Automatic detection → Template selection → Claude AI generation

**Dependencies:**
- Claude AI (Anthropic) for generation
- Google Custom Search for recipient discovery
- Resume parser for student data extraction

---

## 🎉 Summary

The template system ensures every outreach email is:

1. **Concise** - 110-150 words, easy to read
2. **Personalized** - Specific to both parties
3. **Professional** - Appropriate tone and style
4. **Authentic** - Genuine connections, not templates
5. **Effective** - Clear ask, low-pressure

**Result:** Higher response rates from busy professionals who appreciate thoughtful, brief, and specific outreach.

---

**See also:**
- [API_STATUS_REPORT.md](./API_STATUS_REPORT.md) - System status
- [SETUP_GUIDE.md](./SETUP_GUIDE.md) - Initial setup
- [QUICKSTART.md](./QUICKSTART.md) - Quick start guide

