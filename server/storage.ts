import { 
  BlogSource, InsertBlogSource,
  ScrapedPost, InsertScrapedPost,
  AIConfig, InsertAIConfig,
  SMTPConfig, InsertSMTPConfig,
  BloggerAccount, InsertBloggerAccount,
  ProcessingHistory, InsertProcessingHistory,
  RewrittenPost, InsertRewrittenPost
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Blog Sources
  getBlogSource(id: string): Promise<BlogSource | undefined>;
  getAllBlogSources(): Promise<BlogSource[]>;
  createBlogSource(source: InsertBlogSource): Promise<BlogSource>;
  updateBlogSource(id: string, updates: Partial<BlogSource>): Promise<BlogSource | undefined>;
  deleteBlogSource(id: string): Promise<boolean>;

  // Scraped Posts
  getScrapedPost(id: string): Promise<ScrapedPost | undefined>;
  getScrapedPostsBySource(sourceId: string): Promise<ScrapedPost[]>;
  getScrapedPostsByStatus(status: ScrapedPost['status']): Promise<ScrapedPost[]>;
  getAllScrapedPosts(): Promise<ScrapedPost[]>;
  createScrapedPost(post: InsertScrapedPost): Promise<ScrapedPost>;
  updateScrapedPost(id: string, updates: Partial<ScrapedPost>): Promise<ScrapedPost | undefined>;
  deleteScrapedPost(id: string): Promise<boolean>;

  // AI Configs
  getAIConfig(id: string): Promise<AIConfig | undefined>;
  getAllAIConfigs(): Promise<AIConfig[]>;
  getActiveAIConfig(): Promise<AIConfig | undefined>;
  createAIConfig(config: InsertAIConfig): Promise<AIConfig>;
  updateAIConfig(id: string, updates: Partial<AIConfig>): Promise<AIConfig | undefined>;
  deleteAIConfig(id: string): Promise<boolean>;

  // SMTP Configs
  getSMTPConfig(id: string): Promise<SMTPConfig | undefined>;
  getAllSMTPConfigs(): Promise<SMTPConfig[]>;
  getActiveSMTPConfig(): Promise<SMTPConfig | undefined>;
  createSMTPConfig(config: InsertSMTPConfig): Promise<SMTPConfig>;
  updateSMTPConfig(id: string, updates: Partial<SMTPConfig>): Promise<SMTPConfig | undefined>;
  deleteSMTPConfig(id: string): Promise<boolean>;

  // Blogger Accounts
  getBloggerAccount(id: string): Promise<BloggerAccount | undefined>;
  getAllBloggerAccounts(): Promise<BloggerAccount[]>;
  createBloggerAccount(account: InsertBloggerAccount): Promise<BloggerAccount>;
  updateBloggerAccount(id: string, updates: Partial<BloggerAccount>): Promise<BloggerAccount | undefined>;
  deleteBloggerAccount(id: string): Promise<boolean>;

  // Processing History
  getProcessingHistory(id: string): Promise<ProcessingHistory | undefined>;
  getAllProcessingHistory(): Promise<ProcessingHistory[]>;
  createProcessingHistory(history: InsertProcessingHistory): Promise<ProcessingHistory>;
  updateProcessingHistory(id: string, updates: Partial<ProcessingHistory>): Promise<ProcessingHistory | undefined>;

  // Rewritten Posts
  getRewrittenPost(id: string): Promise<RewrittenPost | undefined>;
  getRewrittenPostsByOriginal(originalPostId: string): Promise<RewrittenPost[]>;
  getAllRewrittenPosts(): Promise<RewrittenPost[]>;
  createRewrittenPost(post: InsertRewrittenPost): Promise<RewrittenPost>;
  updateRewrittenPost(id: string, updates: Partial<RewrittenPost>): Promise<RewrittenPost | undefined>;
  deleteRewrittenPost(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private blogSources: Map<string, BlogSource> = new Map();
  private scrapedPosts: Map<string, ScrapedPost> = new Map();
  private aiConfigs: Map<string, AIConfig> = new Map();
  private smtpConfigs: Map<string, SMTPConfig> = new Map();
  private bloggerAccounts: Map<string, BloggerAccount> = new Map();
  private processingHistory: Map<string, ProcessingHistory> = new Map();
  private rewrittenPosts: Map<string, RewrittenPost> = new Map();

  constructor() {}

  // Blog Sources
  async getBlogSource(id: string): Promise<BlogSource | undefined> {
    return this.blogSources.get(id);
  }

  async getAllBlogSources(): Promise<BlogSource[]> {
    return Array.from(this.blogSources.values());
  }

  async createBlogSource(source: InsertBlogSource): Promise<BlogSource> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const blogSource: BlogSource = {
      id,
      ...source,
      lastScraped: undefined,
      postsFound: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.blogSources.set(id, blogSource);
    return blogSource;
  }

  async updateBlogSource(id: string, updates: Partial<BlogSource>): Promise<BlogSource | undefined> {
    const existing = this.blogSources.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.blogSources.set(id, updated);
    return updated;
  }

  async deleteBlogSource(id: string): Promise<boolean> {
    return this.blogSources.delete(id);
  }

  // Scraped Posts
  async getScrapedPost(id: string): Promise<ScrapedPost | undefined> {
    return this.scrapedPosts.get(id);
  }

  async getScrapedPostsBySource(sourceId: string): Promise<ScrapedPost[]> {
    return Array.from(this.scrapedPosts.values()).filter(post => post.sourceId === sourceId);
  }

  async getScrapedPostsByStatus(status: ScrapedPost['status']): Promise<ScrapedPost[]> {
    return Array.from(this.scrapedPosts.values()).filter(post => post.status === status);
  }

  async getAllScrapedPosts(): Promise<ScrapedPost[]> {
    return Array.from(this.scrapedPosts.values());
  }

  async createScrapedPost(post: InsertScrapedPost): Promise<ScrapedPost> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const scrapedPost: ScrapedPost = {
      id,
      ...post,
      scrapedAt: now,
      processedAt: undefined,
    };
    this.scrapedPosts.set(id, scrapedPost);
    return scrapedPost;
  }

  async updateScrapedPost(id: string, updates: Partial<ScrapedPost>): Promise<ScrapedPost | undefined> {
    const existing = this.scrapedPosts.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.scrapedPosts.set(id, updated);
    return updated;
  }

  async deleteScrapedPost(id: string): Promise<boolean> {
    return this.scrapedPosts.delete(id);
  }

  // AI Configs
  async getAIConfig(id: string): Promise<AIConfig | undefined> {
    return this.aiConfigs.get(id);
  }

  async getAllAIConfigs(): Promise<AIConfig[]> {
    return Array.from(this.aiConfigs.values());
  }

  async getActiveAIConfig(): Promise<AIConfig | undefined> {
    return Array.from(this.aiConfigs.values()).find(config => config.isActive);
  }

  async createAIConfig(config: InsertAIConfig): Promise<AIConfig> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const aiConfig: AIConfig = {
      id,
      name: config.name,
      apiKey: config.apiKey,
      model: config.model,
      endpoint: config.endpoint,
      settings: config.settings || {
        temperature: 0.7,
        maxTokens: 4096,
        topP: 0.95,
        topK: 40,
      },
      rewriteSettings: config.rewriteSettings || {
        intensity: 'medium',
        tone: 'professional',
        formality: 'semi-formal',
        language: 'en',
      },
      systemPrompt: config.systemPrompt || 'You are a professional content rewriter.',
      userPromptTemplate: config.userPromptTemplate || 'Please rewrite the following content: {{content}}',
      isActive: config.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    this.aiConfigs.set(id, aiConfig);
    return aiConfig;
  }

  async updateAIConfig(id: string, updates: Partial<AIConfig>): Promise<AIConfig | undefined> {
    const existing = this.aiConfigs.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.aiConfigs.set(id, updated);
    return updated;
  }

  async deleteAIConfig(id: string): Promise<boolean> {
    return this.aiConfigs.delete(id);
  }

  // SMTP Configs
  async getSMTPConfig(id: string): Promise<SMTPConfig | undefined> {
    return this.smtpConfigs.get(id);
  }

  async getAllSMTPConfigs(): Promise<SMTPConfig[]> {
    return Array.from(this.smtpConfigs.values());
  }

  async getActiveSMTPConfig(): Promise<SMTPConfig | undefined> {
    return Array.from(this.smtpConfigs.values()).find(config => config.isActive);
  }

  async createSMTPConfig(config: InsertSMTPConfig): Promise<SMTPConfig> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const smtpConfig: SMTPConfig = {
      id,
      ...config,
      createdAt: now,
      updatedAt: now,
    };
    this.smtpConfigs.set(id, smtpConfig);
    return smtpConfig;
  }

  async updateSMTPConfig(id: string, updates: Partial<SMTPConfig>): Promise<SMTPConfig | undefined> {
    const existing = this.smtpConfigs.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.smtpConfigs.set(id, updated);
    return updated;
  }

  async deleteSMTPConfig(id: string): Promise<boolean> {
    return this.smtpConfigs.delete(id);
  }

  // Blogger Accounts
  async getBloggerAccount(id: string): Promise<BloggerAccount | undefined> {
    return this.bloggerAccounts.get(id);
  }

  async getAllBloggerAccounts(): Promise<BloggerAccount[]> {
    return Array.from(this.bloggerAccounts.values());
  }

  async createBloggerAccount(account: InsertBloggerAccount): Promise<BloggerAccount> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const bloggerAccount: BloggerAccount = {
      id,
      ...account,
      createdAt: now,
      updatedAt: now,
    };
    this.bloggerAccounts.set(id, bloggerAccount);
    return bloggerAccount;
  }

  async updateBloggerAccount(id: string, updates: Partial<BloggerAccount>): Promise<BloggerAccount | undefined> {
    const existing = this.bloggerAccounts.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.bloggerAccounts.set(id, updated);
    return updated;
  }

  async deleteBloggerAccount(id: string): Promise<boolean> {
    return this.bloggerAccounts.delete(id);
  }

  // Processing History
  async getProcessingHistory(id: string): Promise<ProcessingHistory | undefined> {
    return this.processingHistory.get(id);
  }

  async getAllProcessingHistory(): Promise<ProcessingHistory[]> {
    return Array.from(this.processingHistory.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createProcessingHistory(history: InsertProcessingHistory): Promise<ProcessingHistory> {
    const id = `${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 4)}`;
    const now = new Date().toISOString();
    const processingHistory: ProcessingHistory = {
      id,
      ...history,
      createdAt: now,
    };
    this.processingHistory.set(id, processingHistory);
    return processingHistory;
  }

  async updateProcessingHistory(id: string, updates: Partial<ProcessingHistory>): Promise<ProcessingHistory | undefined> {
    const existing = this.processingHistory.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.processingHistory.set(id, updated);
    return updated;
  }

  // Rewritten Posts
  async getRewrittenPost(id: string): Promise<RewrittenPost | undefined> {
    return this.rewrittenPosts.get(id);
  }

  async getRewrittenPostsByOriginal(originalPostId: string): Promise<RewrittenPost[]> {
    return Array.from(this.rewrittenPosts.values()).filter(post => post.originalPostId === originalPostId);
  }

  async getAllRewrittenPosts(): Promise<RewrittenPost[]> {
    return Array.from(this.rewrittenPosts.values());
  }

  async createRewrittenPost(post: InsertRewrittenPost): Promise<RewrittenPost> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const rewrittenPost: RewrittenPost = {
      id,
      ...post,
      createdAt: now,
    };
    this.rewrittenPosts.set(id, rewrittenPost);
    return rewrittenPost;
  }

  async updateRewrittenPost(id: string, updates: Partial<RewrittenPost>): Promise<RewrittenPost | undefined> {
    const existing = this.rewrittenPosts.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...updates };
    this.rewrittenPosts.set(id, updated);
    return updated;
  }

  async deleteRewrittenPost(id: string): Promise<boolean> {
    return this.rewrittenPosts.delete(id);
  }
}

export const storage = new MemStorage();
