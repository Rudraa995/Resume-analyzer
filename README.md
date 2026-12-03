# AI Resume Analyzer & Job Match System

An intelligent AI-powered Resume Analyzer that evaluates resumes, calculates ATS scores, matches them with job descriptions, and identifies skill gaps using AI (Groq).

## Features
- Resume parsing and data extraction
- ATS score calculation
- Job description matching
- Skill gap analysis
- AI-powered insights
- Light / dark mode
- Dashboard with sidebar navigation

## Tech Stack
- Next.js 16 (App Router)
- React 19
- Tailwind CSS 4
- Groq SDK
- unpdf (PDF text extraction)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` in the root:
```bash
GROQ_API_KEY=your_api_key_here
```

3. Run dev server:
```bash
npm run dev
```

Open http://localhost:3000

The legacy Streamlit version is preserved in `legacy/`.
