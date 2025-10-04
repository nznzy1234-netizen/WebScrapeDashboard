import { z } from "zod";

// Blog Source Schema
export const blogSourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().url(),
  method: z.enum(['cheerio', 'puppeteer']),
  selectors: z.object({
    title: z.string(),
    content: z.string(),
    images: z.string().optional(),
  }),
  isActive: z.boolean(),
  lastScraped: z.string().datetime().optional(),
  postsFound: z.number(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const insertBlogSourceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  url: z.string().url("Must be a valid URL"),
  method: z.enum(['cheerio', 'puppeteer']),
  selectors: z.object({
    title: z.string().min(1, "Title selector is required"),
    content: z.string().min(1, "Content selector is required"),
    images: z.string().optional(),
  }),
  isActive: z.boolean().default(true),
});

export type BlogSource = z.infer<typeof blogSourceSchema>;
export type InsertBlogSource = z.infer<typeof insertBlogSourceSchema>;

// Scraped Post Schema
export const scrapedPostSchema = z.object({
  id: z.string(),
  sourceId: z.string(),
  originalTitle: z.string(),
  originalContent: z.string(),
  originalUrl: z.string().url(),
  images: z.array(z.string()),
  wordCount: z.number(),
  status: z.enum(['scraped', 'processing', 'rewritten', 'sent', 'error']),
  scrapedAt: z.string().datetime(),
  processedAt: z.string().datetime().optional(),
});

export const insertScrapedPostSchema = z.object({
  sourceId: z.string(),
  originalTitle: z.string(),
  originalContent: z.string(),
  originalUrl: z.string().url(),
  images: z.array(z.string()).default([]),
  wordCount: z.number(),
  status: z.enum(['scraped', 'processing', 'rewritten', 'sent', 'error']).default('scraped'),
});

export type ScrapedPost = z.infer<typeof scrapedPostSchema>;
export type InsertScrapedPost = z.infer<typeof insertScrapedPostSchema>;

// AI Config Schema
export const aiConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  apiKey: z.string(),
  model: z.string(),
  endpoint: z.string().url().optional(),
  settings: z.object({
    temperature: z.number().min(0).max(1),
    maxTokens: z.number(),
    topP: z.number().min(0).max(1),
    topK: z.number(),
  }),
  rewriteSettings: z.object({
    intensity: z.enum(['light', 'medium', 'heavy', 'complete']),
    tone: z.enum(['professional', 'casual', 'friendly', 'technical', 'conversational']),
    formality: z.enum(['informal', 'semi-formal', 'formal', 'academic']),
    language: z.string(),
  }),
  systemPrompt: z.string(),
  userPromptTemplate: z.string(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const insertAIConfigSchema = z.object({
  name: z.string().min(1, "Name is required"),
  apiKey: z.string().min(1, "API key is required"),
  model: z.string().min(1, "Model is required"),
  endpoint: z.string().url().optional(),
  settings: z.object({
    temperature: z.number().min(0).max(1).default(0.7),
    maxTokens: z.number().default(4096),
    topP: z.number().min(0).max(1).default(0.95),
    topK: z.number().default(40),
  }).optional(),
  rewriteSettings: z.object({
    intensity: z.enum(['light', 'medium', 'heavy', 'complete']).default('medium'),
    tone: z.enum(['professional', 'casual', 'friendly', 'technical', 'conversational']).default('professional'),
    formality: z.enum(['informal', 'semi-formal', 'formal', 'academic']).default('semi-formal'),
    language: z.string().default('en'),
  }).optional(),
  systemPrompt: z.string().optional(),
  userPromptTemplate: z.string().optional(),
  isActive: z.boolean().default(true),
});

export type AIConfig = z.infer<typeof aiConfigSchema>;
export type InsertAIConfig = z.infer<typeof insertAIConfigSchema>;

// SMTP Config Schema
export const smtpConfigSchema = z.object({
  id: z.string(),
  host: z.string(),
  port: z.number(),
  secure: z.boolean(),
  user: z.string(),
  pass: z.string(),
  fromName: z.string().optional(),
  rateLimit: z.number(),
  retryAttempts: z.number(),
  retryDelay: z.number(),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const insertSMTPConfigSchema = z.object({
  host: z.string().min(1, "SMTP host is required"),
  port: z.number().min(1).max(65535),
  secure: z.boolean().default(false),
  user: z.string().email("Must be a valid email"),
  pass: z.string().min(1, "Password is required"),
  fromName: z.string().optional(),
  rateLimit: z.number().default(50),
  retryAttempts: z.number().default(3),
  retryDelay: z.number().default(60),
  isActive: z.boolean().default(true),
});

export type SMTPConfig = z.infer<typeof smtpConfigSchema>;
export type InsertSMTPConfig = z.infer<typeof insertSMTPConfigSchema>;

// Blogger Account Schema
export const bloggerAccountSchema = z.object({
  id: z.string(),
  blogName: z.string(),
  blogUrl: z.string().url(),
  secretEmail: z.string().email(),
  publishMode: z.enum(['draft', 'publish']),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const insertBloggerAccountSchema = z.object({
  blogName: z.string().min(1, "Blog name is required"),
  blogUrl: z.string().url("Must be a valid URL"),
  secretEmail: z.string().email("Must be a valid email ending with @blogger.com"),
  publishMode: z.enum(['draft', 'publish']).default('draft'),
  isActive: z.boolean().default(true),
});

export type BloggerAccount = z.infer<typeof bloggerAccountSchema>;
export type InsertBloggerAccount = z.infer<typeof insertBloggerAccountSchema>;

// Processing History Schema
export const processingHistorySchema = z.object({
  id: z.string(),
  sourceUrl: z.string().url(),
  originalTitle: z.string(),
  finalTitle: z.string(),
  aiProvider: z.string(),
  bloggerAccountId: z.string(),
  status: z.enum(['sent', 'draft', 'error', 'processing']),
  errorMessage: z.string().optional(),
  similarity: z.number().optional(),
  wordCount: z.number(),
  createdAt: z.string().datetime(),
});

export const insertProcessingHistorySchema = z.object({
  sourceUrl: z.string().url(),
  originalTitle: z.string(),
  finalTitle: z.string(),
  aiProvider: z.string(),
  bloggerAccountId: z.string(),
  status: z.enum(['sent', 'draft', 'error', 'processing']),
  errorMessage: z.string().optional(),
  similarity: z.number().optional(),
  wordCount: z.number(),
});

export type ProcessingHistory = z.infer<typeof processingHistorySchema>;
export type InsertProcessingHistory = z.infer<typeof insertProcessingHistorySchema>;

// Rewritten Post Schema
export const rewrittenPostSchema = z.object({
  id: z.string(),
  originalPostId: z.string(),
  rewrittenTitle: z.string(),
  rewrittenContent: z.string(),
  aiConfigId: z.string(),
  similarity: z.number().optional(),
  wordCount: z.number(),
  status: z.enum(['ready', 'sent', 'error']),
  createdAt: z.string().datetime(),
});

export const insertRewrittenPostSchema = z.object({
  originalPostId: z.string(),
  rewrittenTitle: z.string(),
  rewrittenContent: z.string(),
  aiConfigId: z.string(),
  similarity: z.number().optional(),
  wordCount: z.number(),
  status: z.enum(['ready', 'sent', 'error']).default('ready'),
});

export type RewrittenPost = z.infer<typeof rewrittenPostSchema>;
export type InsertRewrittenPost = z.infer<typeof insertRewrittenPostSchema>;
