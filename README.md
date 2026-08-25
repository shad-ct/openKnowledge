# Knowledge Library: Dynamic Discovery Hub

A production-grade web application to explore, search, and map the architecture of human knowledge. The application bridges a local SQLite cache with the live scholarly OpenAlex registry, offering dynamic keyset infinite-scrolling, citation mapping, and lazy AI-generated work summaries.

---

## 🎯 Aim & Purpose

Modern research platforms are often clunky and fragmented. The **Knowledge Library** is designed to provide a cohesive, visually stunning, and interactive portal for researchers, students, and life-long learners. 

Key features include:
1. **Dynamic Ingestion Loop**: Instantly queries local records and seamlessly falls back to OpenAlex, automatically caching new results locally in the background.
2. **Lazy AI Summarizer**: Leverages Google's Gemini 1.5 API to generate ELI12 (Explain Like I'm 12) summaries, technical prerequisites, and core takeaways on-demand, caching them for future readers.
3. **Stable Keyset Pagination**: Uses opaque Base64 cursor tokens and database compound indexes to stream search results, catalogs, and history smoothly without row duplication or skips.
4. **Visual citation & open-access lookup**: Instantly detects free open-access (OA) copies using Unpaywall indicators and provides direct links to PDFs.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Database**: SQLite with Prisma ORM v6
- **Styling**: Tailwind CSS (Tailored Midnight Dark theme)
- **External Scholarly APIs**: OpenAlex Registry (Works & Authors), Unpaywall (Open Access Detection)
- **AI Backend**: Google Gemini 1.5 (generative summaries)

---

## 🚀 Setup & Installation

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) (v18 or higher) and `npm` installed.

### 2. Clone and Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory:
```env
DATABASE_URL="file:./prisma/dev.db"
AI_API_KEY="your-gemini-api-key"
UNPAYWALL_EMAIL="your-email@example.com"
```

### 4. Database Setup & Seeding
Prepare the SQLite database and seed initial landmark publications:
```bash
npx prisma db push
npx tsx prisma/seed.ts
```

### 5. Running the App locally
Launch the development server:
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 📖 How to Use

- **Search & Filter**: Type queries in the Hero search bar. Filter results instantly by "Papers" vs "Books". Scroll down to trigger infinite keyset-based loading.
- **Surprise Me**: Click the "Surprise Me" button to pull a curated, random topic work.
- **Reading Progress & Saves**: On any work detail view, add items to your library, change reading statuses (e.g. *Want to Read*, *Currently Reading*), and track progress with the slider.
- **AI Summary Cards**: On a work page, click "Generate AI Summary" to trigger a lazy call to Google Gemini. 
- **Personal Dashboard**: Visit the `/library` path to view and manage your saved items, reading history lists, and reviews.
