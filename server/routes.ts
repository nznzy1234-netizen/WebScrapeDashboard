import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { scrapeContent } from "./services/scraper";
import { rewriteContent } from "./services/gemini";
import { sendEmailToBlogger } from "./services/emailService";
import { 
  insertBlogSourceSchema,
  insertAIConfigSchema,
  insertSMTPConfigSchema,
  insertBloggerAccountSchema,
  insertScrapedPostSchema,
  insertRewrittenPostSchema,
  insertProcessingHistorySchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Dashboard stats endpoint
  app.get("/api/stats", async (_req, res) => {
    try {
      const blogSources = await storage.getAllBlogSources();
      const processingHistory = await storage.getAllProcessingHistory();
      const scrapedPosts = await storage.getAllScrapedPosts();
      
      const activeSources = blogSources.filter(s => s.isActive).length;
      const thisMonth = new Date();
      thisMonth.setDate(1);
      const postsThisMonth = processingHistory.filter(h => 
        new Date(h.createdAt) >= thisMonth && h.status === 'sent'
      ).length;
      const pendingPosts = scrapedPosts.filter(p => p.status === 'scraped').length;
      const failedPosts = processingHistory.filter(h => h.status === 'error').length;

      res.json({
        activeSources,
        postsThisMonth,
        pendingPosts,
        failedPosts,
        recentActivity: processingHistory.slice(0, 10)
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Blog Sources CRUD
  app.get("/api/blog-sources", async (_req, res) => {
    try {
      const sources = await storage.getAllBlogSources();
      res.json(sources);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch blog sources" });
    }
  });

  app.post("/api/blog-sources", async (req, res) => {
    try {
      const data = insertBlogSourceSchema.parse(req.body);
      const source = await storage.createBlogSource(data);
      res.json(source);
    } catch (error) {
      res.status(400).json({ message: "Invalid blog source data" });
    }
  });

  app.put("/api/blog-sources/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const source = await storage.updateBlogSource(id, updates);
      if (!source) {
        return res.status(404).json({ message: "Blog source not found" });
      }
      res.json(source);
    } catch (error) {
      res.status(500).json({ message: "Failed to update blog source" });
    }
  });

  app.delete("/api/blog-sources/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteBlogSource(id);
      if (!deleted) {
        return res.status(404).json({ message: "Blog source not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete blog source" });
    }
  });

  // Scraping endpoint
  app.post("/api/scrape", async (req, res) => {
    try {
      const { sourceId, maxPosts = 10 } = req.body;
      
      let sources = [];
      if (sourceId === 'all') {
        sources = await storage.getAllBlogSources();
        sources = sources.filter(s => s.isActive);
      } else {
        const source = await storage.getBlogSource(sourceId);
        if (!source) {
          return res.status(404).json({ message: "Blog source not found" });
        }
        sources = [source];
      }

      let totalScraped = 0;
      for (const source of sources) {
        try {
          const posts = await scrapeContent(source, maxPosts);
          for (const post of posts) {
            await storage.createScrapedPost({
              sourceId: source.id,
              originalTitle: post.title,
              originalContent: post.content,
              originalUrl: post.url,
              images: post.images,
              wordCount: post.content.split(' ').length,
              status: 'scraped',
            });
          }
          
          await storage.updateBlogSource(source.id, {
            lastScraped: new Date().toISOString(),
            postsFound: posts.length
          });
          
          totalScraped += posts.length;
        } catch (error) {
          console.error(`Failed to scrape ${source.name}:`, error);
        }
      }

      res.json({ scrapedCount: totalScraped });
    } catch (error) {
      res.status(500).json({ message: "Scraping failed" });
    }
  });

  // Test scraping endpoint
  app.post("/api/blog-sources/:id/test", async (req, res) => {
    try {
      const { id } = req.params;
      const source = await storage.getBlogSource(id);
      if (!source) {
        return res.status(404).json({ message: "Blog source not found" });
      }

      const posts = await scrapeContent(source, 1);
      res.json({ success: true, samplePost: posts[0] || null });
    } catch (error) {
      res.status(500).json({ message: "Test scraping failed", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Get scraped posts
  app.get("/api/scraped-posts", async (req, res) => {
    try {
      const { status } = req.query;
      let posts;
      if (status) {
        posts = await storage.getScrapedPostsByStatus(status as any);
      } else {
        posts = await storage.getAllScrapedPosts();
      }
      res.json(posts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch scraped posts" });
    }
  });

  // AI rewrite endpoint
  app.post("/api/rewrite", async (req, res) => {
    try {
      const { postId } = req.body;
      const post = await storage.getScrapedPost(postId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }

      const aiConfig = await storage.getActiveAIConfig();
      if (!aiConfig) {
        return res.status(400).json({ message: "No active AI configuration found" });
      }

      await storage.updateScrapedPost(postId, { status: 'processing' });

      try {
        const rewrittenContent = await rewriteContent(post.originalContent, aiConfig);
        
        const rewrittenPost = await storage.createRewrittenPost({
          originalPostId: postId,
          rewrittenTitle: post.originalTitle, // Could be rewritten too
          rewrittenContent,
          aiConfigId: aiConfig.id,
          wordCount: rewrittenContent.split(' ').length,
          status: 'ready',
        });

        await storage.updateScrapedPost(postId, { 
          status: 'rewritten',
          processedAt: new Date().toISOString()
        });

        res.json(rewrittenPost);
      } catch (error) {
        await storage.updateScrapedPost(postId, { status: 'error' });
        throw error;
      }
    } catch (error) {
      res.status(500).json({ message: "AI rewriting failed" });
    }
  });

  // Send to Blogger endpoint
  app.post("/api/send-to-blogger", async (req, res) => {
    try {
      const { rewrittenPostId, bloggerAccountId } = req.body;
      
      const rewrittenPost = await storage.getRewrittenPost(rewrittenPostId);
      if (!rewrittenPost) {
        return res.status(404).json({ message: "Rewritten post not found" });
      }

      const bloggerAccount = await storage.getBloggerAccount(bloggerAccountId);
      if (!bloggerAccount) {
        return res.status(404).json({ message: "Blogger account not found" });
      }

      const smtpConfig = await storage.getActiveSMTPConfig();
      if (!smtpConfig) {
        return res.status(400).json({ message: "No active SMTP configuration found" });
      }

      const originalPost = await storage.getScrapedPost(rewrittenPost.originalPostId);
      if (!originalPost) {
        return res.status(404).json({ message: "Original post not found" });
      }

      try {
        await sendEmailToBlogger({
          to: bloggerAccount.secretEmail,
          subject: rewrittenPost.rewrittenTitle,
          content: rewrittenPost.rewrittenContent,
          images: originalPost.images,
          smtpConfig
        });

        await storage.createProcessingHistory({
          sourceUrl: originalPost.originalUrl,
          originalTitle: originalPost.originalTitle,
          finalTitle: rewrittenPost.rewrittenTitle,
          aiProvider: 'Gemini AI',
          bloggerAccountId,
          status: bloggerAccount.publishMode === 'publish' ? 'sent' : 'draft',
          wordCount: rewrittenPost.wordCount,
        });

        await storage.updateRewrittenPost(rewrittenPostId, { status: 'sent' });

        res.json({ success: true });
      } catch (error) {
        await storage.createProcessingHistory({
          sourceUrl: originalPost.originalUrl,
          originalTitle: originalPost.originalTitle,
          finalTitle: rewrittenPost.rewrittenTitle,
          aiProvider: 'Gemini AI',
          bloggerAccountId,
          status: 'error',
          errorMessage: error instanceof Error ? error.message : String(error),
          wordCount: rewrittenPost.wordCount,
        });

        throw error;
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to send to Blogger" });
    }
  });

  // Get rewritten posts
  app.get("/api/rewritten-posts", async (_req, res) => {
    try {
      const posts = await storage.getAllRewrittenPosts();
      res.json(posts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rewritten posts" });
    }
  });

  // Processing history
  app.get("/api/history", async (_req, res) => {
    try {
      const history = await storage.getAllProcessingHistory();
      res.json(history);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch processing history" });
    }
  });

  // AI Config CRUD
  app.get("/api/ai-configs", async (_req, res) => {
    try {
      const configs = await storage.getAllAIConfigs();
      res.json(configs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch AI configurations" });
    }
  });

  app.post("/api/ai-configs", async (req, res) => {
    try {
      const data = insertAIConfigSchema.parse(req.body);
      const config = await storage.createAIConfig(data);
      res.json(config);
    } catch (error) {
      res.status(400).json({ message: "Invalid AI configuration data" });
    }
  });

  app.put("/api/ai-configs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const config = await storage.updateAIConfig(id, updates);
      if (!config) {
        return res.status(404).json({ message: "AI configuration not found" });
      }
      res.json(config);
    } catch (error) {
      res.status(500).json({ message: "Failed to update AI configuration" });
    }
  });

  // Test AI endpoint
  app.post("/api/ai-configs/test", async (req, res) => {
    try {
      const { apiKey, model, testContent = "This is a test content for AI rewriting." } = req.body;
      
      const testConfig = {
        id: 'test',
        name: 'Test Config',
        apiKey,
        model,
        settings: { temperature: 0.7, maxTokens: 4096, topP: 0.95, topK: 40 },
        rewriteSettings: { intensity: 'medium', tone: 'professional', formality: 'semi-formal', language: 'en' },
        systemPrompt: 'You are a professional content rewriter.',
        userPromptTemplate: 'Please rewrite: {{content}}',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = await rewriteContent(testContent, testConfig);
      res.json({ success: true, result });
    } catch (error) {
      res.status(500).json({ message: "AI test failed", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // SMTP Config CRUD
  app.get("/api/smtp-configs", async (_req, res) => {
    try {
      const configs = await storage.getAllSMTPConfigs();
      res.json(configs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch SMTP configurations" });
    }
  });

  app.post("/api/smtp-configs", async (req, res) => {
    try {
      const data = insertSMTPConfigSchema.parse(req.body);
      const config = await storage.createSMTPConfig(data);
      res.json(config);
    } catch (error) {
      res.status(400).json({ message: "Invalid SMTP configuration data" });
    }
  });

  app.put("/api/smtp-configs/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const config = await storage.updateSMTPConfig(id, updates);
      if (!config) {
        return res.status(404).json({ message: "SMTP configuration not found" });
      }
      res.json(config);
    } catch (error) {
      res.status(500).json({ message: "Failed to update SMTP configuration" });
    }
  });

  // Test SMTP endpoint
  app.post("/api/smtp-configs/test", async (req, res) => {
    try {
      const { host, port, secure, user, pass, testEmail } = req.body;
      
      const testConfig = {
        id: 'test',
        host, port, secure, user, pass,
        fromName: 'Blog Sync AI Test',
        rateLimit: 50,
        retryAttempts: 3,
        retryDelay: 60,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await sendEmailToBlogger({
        to: testEmail,
        subject: 'SMTP Test Email',
        content: 'This is a test email to verify SMTP configuration.',
        images: [],
        smtpConfig: testConfig
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "SMTP test failed", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Blogger Accounts CRUD
  app.get("/api/blogger-accounts", async (_req, res) => {
    try {
      const accounts = await storage.getAllBloggerAccounts();
      res.json(accounts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch Blogger accounts" });
    }
  });

  app.post("/api/blogger-accounts", async (req, res) => {
    try {
      const data = insertBloggerAccountSchema.parse(req.body);
      const account = await storage.createBloggerAccount(data);
      res.json(account);
    } catch (error) {
      res.status(400).json({ message: "Invalid Blogger account data" });
    }
  });

  app.put("/api/blogger-accounts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const account = await storage.updateBloggerAccount(id, updates);
      if (!account) {
        return res.status(404).json({ message: "Blogger account not found" });
      }
      res.json(account);
    } catch (error) {
      res.status(500).json({ message: "Failed to update Blogger account" });
    }
  });

  app.delete("/api/blogger-accounts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteBloggerAccount(id);
      if (!deleted) {
        return res.status(404).json({ message: "Blogger account not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete Blogger account" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
