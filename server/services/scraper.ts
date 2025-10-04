import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';
import { BlogSource } from '@shared/schema';

export interface ScrapedContent {
  title: string;
  content: string;
  url: string;
  images: string[];
}

export async function scrapeContent(source: BlogSource, maxPosts: number = 10): Promise<ScrapedContent[]> {
  if (source.method === 'puppeteer') {
    return scrapeDynamic(source, maxPosts);
  } else {
    return scrapeStatic(source, maxPosts);
  }
}

async function scrapeStatic(source: BlogSource, maxPosts: number): Promise<ScrapedContent[]> {
  try {
    const response = await fetch(source.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    const posts: ScrapedContent[] = [];

    // Find all post containers (common patterns)
    const postSelectors = [
      'article',
      '.post', '.post-item', '.blog-post',
      '.entry', '.entry-content',
      '.content-item', '.post-content',
      '[class*="post"]'
    ];

    let postElements = $();
    for (const selector of postSelectors) {
      postElements = $(selector);
      if (postElements.length > 0) break;
    }

    // If no posts found, try to get content from the page itself
    if (postElements.length === 0) {
      const title = $(source.selectors.title).first().text().trim() || 
                   $('h1').first().text().trim() || 
                   $('title').text().trim();
      
      const content = $(source.selectors.content).html() || 
                     $('main').html() || 
                     $('.content').html() || 
                     $('body').html();

      if (title && content) {
        const images = extractImages($, source.selectors.images);
        posts.push({
          title: sanitizeText(title),
          content: sanitizeHtml(content),
          url: source.url,
          images
        });
      }
    } else {
      // Extract from individual post elements
      postElements.slice(0, maxPosts).each((_, element) => {
        const $post = $(element);
        
        const title = $post.find(source.selectors.title).first().text().trim() || 
                     $post.find('h1, h2, h3').first().text().trim();
        
        const content = $post.find(source.selectors.content).html() || 
                       $post.html();
        
        const images = extractImagesFromElement($, $post, source.selectors.images);
        
        // Try to find individual post URL
        let postUrl = source.url;
        const linkElement = $post.find('a[href*="http"]').first();
        if (linkElement.length > 0) {
          postUrl = linkElement.attr('href') || source.url;
        }

        if (title && content) {
          posts.push({
            title: sanitizeText(title),
            content: sanitizeHtml(content),
            url: postUrl,
            images
          });
        }
      });
    }

    return posts;
  } catch (error) {
    throw new Error(`Failed to scrape ${source.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function scrapeDynamic(source: BlogSource, maxPosts: number): Promise<ScrapedContent[]> {
  let browser;
  
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    
    await page.goto(source.url, { 
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    // Wait a bit more for dynamic content
    await new Promise(resolve => setTimeout(resolve, 2000));

    const posts = await page.evaluate((selectors, maxPosts, sourceUrl) => {
      const posts: ScrapedContent[] = [];
      
      // Try to find post containers
      const postSelectors = [
        'article',
        '.post', '.post-item', '.blog-post',
        '.entry', '.entry-content',
        '.content-item', '.post-content',
        '[class*="post"]'
      ];

      let postElements: NodeListOf<Element> | null = null;
      for (const selector of postSelectors) {
        postElements = document.querySelectorAll(selector);
        if (postElements.length > 0) break;
      }

      if (!postElements || postElements.length === 0) {
        // Try to get content from the page itself
        const titleEl = document.querySelector(selectors.title) || 
                       document.querySelector('h1') || 
                       document.querySelector('title');
        
        const contentEl = document.querySelector(selectors.content) || 
                         document.querySelector('main') || 
                         document.querySelector('.content');

        if (titleEl && contentEl) {
          const images: string[] = [];
          if (selectors.images) {
            const imgElements = contentEl.querySelectorAll(selectors.images);
            imgElements.forEach(img => {
              const src = img.getAttribute('src');
              if (src) images.push(src);
            });
          }

          posts.push({
            title: titleEl.textContent?.trim() || '',
            content: contentEl.innerHTML || '',
            url: sourceUrl,
            images
          });
        }
      } else {
        // Extract from individual posts
        Array.from(postElements).slice(0, maxPosts).forEach(postEl => {
          const titleEl = postEl.querySelector(selectors.title) || 
                         postEl.querySelector('h1, h2, h3');
          
          const contentEl = postEl.querySelector(selectors.content) || postEl;
          
          const images: string[] = [];
          if (selectors.images) {
            const imgElements = postEl.querySelectorAll(selectors.images);
            imgElements.forEach(img => {
              const src = img.getAttribute('src');
              if (src) images.push(src);
            });
          }

          let postUrl = sourceUrl;
          const linkEl = postEl.querySelector('a[href*="http"]');
          if (linkEl) {
            postUrl = linkEl.getAttribute('href') || sourceUrl;
          }

          if (titleEl && contentEl) {
            posts.push({
              title: titleEl.textContent?.trim() || '',
              content: contentEl.innerHTML || '',
              url: postUrl,
              images
            });
          }
        });
      }

      return posts;
    }, source.selectors, maxPosts, source.url);

    return posts.map(post => ({
      ...post,
      title: sanitizeText(post.title),
      content: sanitizeHtml(post.content)
    }));

  } catch (error) {
    throw new Error(`Failed to scrape ${source.name} with Puppeteer: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

function extractImages($: cheerio.CheerioAPI, imageSelector?: string): string[] {
  const images: string[] = [];
  const selector = imageSelector || 'img';
  
  $(selector).each((_, img) => {
    const src = $(img).attr('src');
    if (src) {
      // Convert relative URLs to absolute
      try {
        const url = new URL(src);
        images.push(url.href);
      } catch {
        // Assume it's a relative URL, would need base URL to convert
        images.push(src);
      }
    }
  });

  return images;
}

function extractImagesFromElement($: cheerio.CheerioAPI, $element: cheerio.Cheerio<any>, imageSelector?: string): string[] {
  const images: string[] = [];
  const selector = imageSelector || 'img';
  
  $element.find(selector).each((_, img) => {
    const src = $(img).attr('src');
    if (src) {
      images.push(src);
    }
  });

  return images;
}

function sanitizeText(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s\-.,!?()]/g, '')
    .trim();
}

function sanitizeHtml(html: string): string {
  // Remove scripts, styles, and other dangerous elements
  const $ = cheerio.load(html);
  
  $('script, style, iframe, object, embed, form, input, button').remove();
  
  // Clean up attributes
  $('*').each((_, el: any) => {
    const $el = $(el);
    const allowedAttrs = ['href', 'src', 'alt', 'title'];
    
    Object.keys(el.attribs || {}).forEach(attr => {
      if (!allowedAttrs.includes(attr)) {
        $el.removeAttr(attr);
      }
    });
  });

  return $.html();
}
