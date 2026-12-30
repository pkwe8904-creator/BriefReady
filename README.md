
# BriefReady

### Turn vague client requests into clear, actionable project briefs.

BriefReady is an AI-powered project requirements analysis tool designed for freelancers, agencies and small teams.

It transforms unstructured client requests into organised project briefs by identifying confirmed requirements, unclear statements and missing project decisions.

## Live Application

https://brief-ready-taupe-three.vercel.app/

## Features

- **AI Requirement Analysis:** Analyse client requests using OpenAI.
- **Confirmed Requirements:** Identify explicitly stated requirements with original source phrases.
- **Unclear Requirements:** Highlight vague or ambiguous statements.
- **Missing Decisions:** Identify important information that the client has not provided.
- **Deliverables Checklist:** Organise requested project outputs.
- **Client Questions:** Generate prioritised questions for clarification.
- **Editable Project Brief:** Review and modify generated content.
- **PDF Export:** Download a professional project requirements report.
- **Copy Brief:** Copy the complete project brief.

## Technology Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- OpenAI API
- Zod
- jsPDF
- Vercel
- GitHub

## How It Works

1. Paste a client's project request.
2. Generate an AI-powered requirements analysis.
3. Review confirmed, unclear and missing information.
4. Edit the generated brief and deliverables.
5. Review prioritised questions for the client.
6. Copy the brief or download it as a PDF.

## Run Locally

### Requirements

- Node.js 20.9 or newer
- npm
- OpenAI API key

### Installation

```bash
git clone https://github.com/pkwe8904-creator/BriefReady.git
cd BriefReady
npm install
```

Create a `.env.local` file in the project root:

```env
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Architecture

- Frontend: Next.js and React.
- API: Next.js server-side API route.
- AI processing: OpenAI Responses API.
- Validation: Zod and structured JSON output.
- PDF generation: jsPDF.
- Deployment: Vercel.

The OpenAI API key is stored as a server-side environment variable and is not exposed in the frontend.

## Planned Round 3 Improvements

1. **Advanced Requirement Intelligence:** Improve ambiguity detection, requirement relationships and prioritisation.
2. **Professional Document Export:** Expand export capabilities with PDF and DOCX formats.
3. **Project History:** Allow users to save, revisit and compare previous project briefs.

## Team

**Binary Brains**

Alliance University

## Responsible AI

BriefReady generates AI-assisted project analysis. Users should review generated content and verify requirements with clients before making project commitments.
