# Blog Sync AI - Content Automation Platform

## Overview

Blog Sync AI is a web-based content automation platform that scrapes blog posts from multiple sources, rewrites them using AI (Google Gemini), and publishes them to Blogger via email (Post by Email feature). The application uses a file-based storage system (JSON) instead of a traditional database, designed for simplicity and ease of deployment.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React with TypeScript for UI components
- Vite as the build tool and development server
- Wouter for client-side routing
- TanStack Query (React Query) for data fetching and caching
- Shadcn/ui component library with Radix UI primitives
- Tailwind CSS for styling

**Design Patterns:**
- Single Page Application (SPA) with client-side routing
- Component-based architecture with reusable UI components
- Centralized API request handling via query client
- Form validation using React Hook Form with Zod schemas
- Toast notifications for user feedback

**Key Features:**
- Dashboard with statistics and activity monitoring
- Blog source management (add/edit/delete sources)
- Post processing workflow (scrape → rewrite → send)
- History and logging interface
- Configuration panels for AI, SMTP, and Blogger accounts

### Backend Architecture

**Technology Stack:**
- Node.js with Express.js server
- TypeScript for type safety
- File-based storage using JSON files
- Drizzle ORM configured for PostgreSQL (currently unused, schema defined for future migration)

**Design Patterns:**
- RESTful API architecture
- In-memory storage implementation with file persistence
- Service layer pattern for business logic (scraper, AI, email)
- Schema validation using Zod
- Middleware-based request/response logging

**Core Services:**

1. **Scraper Service** (`server/services/scraper.ts`)
   - Supports both static (Cheerio) and dynamic (Puppeteer) scraping
   - Configurable CSS selectors per blog source
   - Automatic content extraction (title, content, images)
   - Word count calculation

2. **AI Rewriting Service** (`server/services/gemini.ts`)
   - Google Gemini API integration
   - Configurable prompts with template variables
   - Customizable rewriting parameters (intensity, tone, formality, language)
   - Temperature and token limit controls

3. **Email Service** (`server/services/emailService.ts`)
   - Nodemailer for SMTP integration
   - Image attachment support (up to 10 images)
   - Blogger Post by Email compatibility
   - SMTP connection verification

### Data Storage

**File-Based Storage Implementation:**
- JSON files stored in `/storage` directory
- In-memory caching for performance
- CRUD operations abstracted through storage interface
- Automatic file creation and persistence

**Data Models:**
- Blog Sources: Source URLs with scraping configurations
- Scraped Posts: Raw content extracted from sources
- Rewritten Posts: AI-processed content
- Processing History: Audit trail of all operations
- AI Configs: Gemini API settings and prompts
- SMTP Configs: Email server settings
- Blogger Accounts: Post by Email addresses

**Data Flow:**
1. User configures blog sources with selectors
2. Scraper extracts posts and stores as ScrapedPost
3. AI service rewrites content and creates RewrittenPost
4. Email service sends to Blogger via SMTP
5. ProcessingHistory records the complete workflow

### External Dependencies

**Third-Party Services:**
- **Google Gemini API**: AI content rewriting
  - Model: gemini-2.5-flash (configurable)
  - Features: System prompts, temperature control, token limits
  - Template-based prompt system

- **Blogger Post by Email**: Publishing mechanism
  - Uses email-to-post feature (username.secretword@blogger.com)
  - Subject becomes post title
  - Body becomes post content
  - Images sent as attachments
  - Limitations: No labels/tags support via email

**NPM Packages:**
- `cheerio`: Static HTML parsing for web scraping
- `puppeteer`: Headless browser for dynamic content scraping
- `nodemailer`: SMTP email sending
- `@google/genai`: Google Gemini AI SDK
- `@neondatabase/serverless`: Neon PostgreSQL client (prepared for future use)
- `drizzle-orm`: Database ORM (schema defined, not actively used)

**Database (Future Migration):**
- Drizzle ORM configured for PostgreSQL
- Schema defined in `shared/schema.ts`
- Migration files prepared in `/migrations`
- Currently using file storage, ready to migrate to Neon DB when needed

**Development Tools:**
- Vite plugins for Replit integration (cartographer, dev banner, error overlay)
- TypeScript for type safety across stack
- ESBuild for server bundling