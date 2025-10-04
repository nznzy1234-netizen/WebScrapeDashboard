import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { BlogSource, ScrapedPost, RewrittenPost, BloggerAccount } from "@shared/schema";

export default function ProcessPosts() {
  const [selectedSourceId, setSelectedSourceId] = useState('all');
  const [maxPosts, setMaxPosts] = useState(10);
  const [previewPost, setPreviewPost] = useState<ScrapedPost | null>(null);
  const [comparePost, setComparePost] = useState<{ original: ScrapedPost; rewritten: RewrittenPost } | null>(null);
  const [isScrapingInProgress, setIsScrapingInProgress] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sources = [] } = useQuery<BlogSource[]>({
    queryKey: ['/api/blog-sources'],
  });

  const { data: scrapedPosts = [] } = useQuery<ScrapedPost[]>({
    queryKey: ['/api/scraped-posts'],
    refetchInterval: 5000,
  });

  const { data: rewrittenPosts = [] } = useQuery<RewrittenPost[]>({
    queryKey: ['/api/rewritten-posts'],
    refetchInterval: 5000,
  });

  const { data: bloggerAccounts = [] } = useQuery<BloggerAccount[]>({
    queryKey: ['/api/blogger-accounts'],
  });

  const scrapeMutation = useMutation({
    mutationFn: (data: { sourceId: string; maxPosts: number }) => 
      apiRequest('POST', '/api/scrape', data),
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/scraped-posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      setIsScrapingInProgress(false);
      toast({ 
        title: "Scraping completed", 
        description: `Found ${response.scrapedCount} new posts` 
      });
    },
    onError: () => {
      setIsScrapingInProgress(false);
      toast({ title: "Scraping failed", variant: "destructive" });
    },
  });

  const rewriteMutation = useMutation({
    mutationFn: (postId: string) => apiRequest('POST', '/api/rewrite', { postId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/scraped-posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/rewritten-posts'] });
      toast({ title: "AI rewriting completed" });
    },
    onError: () => {
      toast({ title: "AI rewriting failed", variant: "destructive" });
    },
  });

  const sendToBloggerMutation = useMutation({
    mutationFn: (data: { rewrittenPostId: string; bloggerAccountId: string }) => 
      apiRequest('POST', '/api/send-to-blogger', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rewritten-posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({ title: "Successfully sent to Blogger" });
    },
    onError: () => {
      toast({ title: "Failed to send to Blogger", variant: "destructive" });
    },
  });

  const handleStartScraping = () => {
    setIsScrapingInProgress(true);
    scrapeMutation.mutate({ sourceId: selectedSourceId, maxPosts });
  };

  const pendingPosts = scrapedPosts.filter(post => post.status === 'scraped');
  const processingPosts = scrapedPosts.filter(post => post.status === 'processing');
  const readyPosts = rewrittenPosts.filter(post => post.status === 'ready');

  return (
    <div className="p-8" data-testid="process-posts-page">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">Process Posts</h2>
        <p className="text-muted-foreground">Scrape, rewrite, and publish content to Blogger</p>
      </div>

      {/* Workflow Steps */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-chart-1/10 rounded-full flex items-center justify-center">
                <span className="text-sm font-bold text-chart-1">1</span>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Scrape Content</h3>
                <p className="text-xs text-muted-foreground">Extract posts from source blogs</p>
              </div>
            </div>
            <i className="fas fa-arrow-right text-muted-foreground"></i>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-chart-2/10 rounded-full flex items-center justify-center">
                <span className="text-sm font-bold text-chart-2">2</span>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Preview</h3>
                <p className="text-xs text-muted-foreground">Review extracted content</p>
              </div>
            </div>
            <i className="fas fa-arrow-right text-muted-foreground"></i>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-chart-3/10 rounded-full flex items-center justify-center">
                <span className="text-sm font-bold text-chart-3">3</span>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">AI Rewrite</h3>
                <p className="text-xs text-muted-foreground">Process with Gemini AI</p>
              </div>
            </div>
            <i className="fas fa-arrow-right text-muted-foreground"></i>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-chart-4/10 rounded-full flex items-center justify-center">
                <span className="text-sm font-bold text-chart-4">4</span>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Send to Blogger</h3>
                <p className="text-xs text-muted-foreground">Publish via email</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Scrape Section */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <i className="fas fa-download text-primary"></i>
            Step 1: Scrape New Content
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <Label htmlFor="sourceSelect">Select Blog Source</Label>
              <Select value={selectedSourceId} onValueChange={setSelectedSourceId}>
                <SelectTrigger data-testid="select-blog-source">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Active Sources</SelectItem>
                  {sources.filter(s => s.isActive).map(source => (
                    <SelectItem key={source.id} value={source.id}>{source.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="maxPosts">Max Posts to Scrape</Label>
              <Input 
                id="maxPosts"
                type="number" 
                value={maxPosts}
                onChange={(e) => setMaxPosts(parseInt(e.target.value) || 10)}
                min="1"
                max="100"
                data-testid="input-max-posts"
              />
            </div>
          </div>
          <Button 
            onClick={handleStartScraping}
            disabled={scrapeMutation.isPending || isScrapingInProgress}
            data-testid="button-start-scraping"
          >
            {scrapeMutation.isPending || isScrapingInProgress ? (
              <>
                <i className="fas fa-spinner fa-spin mr-2"></i>
                Scraping...
              </>
            ) : (
              <>
                <i className="fas fa-play mr-2"></i>
                Start Scraping
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Scraped Posts List */}
      <Card className="mb-6">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <i className="fas fa-list text-primary"></i>
            Step 2: Scraped Posts ({pendingPosts.length} Pending Processing)
          </h3>
          <div className="space-y-3">
            {pendingPosts.length === 0 ? (
              <div className="text-center py-8">
                <i className="fas fa-inbox text-4xl text-muted-foreground mb-4"></i>
                <p className="text-muted-foreground">No scraped posts pending processing</p>
              </div>
            ) : (
              pendingPosts.map((post) => {
                const source = sources.find(s => s.id === post.sourceId);
                return (
                  <Card key={post.id} className="border">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground mb-2">{post.originalTitle}</h4>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                            <span><i className="fas fa-globe mr-1"></i> {source?.name}</span>
                            <span><i className="fas fa-calendar mr-1"></i> Scraped {new Date(post.scrapedAt).toLocaleString()}</span>
                            <span><i className="fas fa-align-left mr-1"></i> {post.wordCount} words</span>
                            <span><i className="fas fa-image mr-1"></i> {post.images.length} images</span>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {post.originalContent.replace(/<[^>]*>/g, '').substring(0, 200)}...
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setPreviewPost(post)}
                            data-testid={`button-preview-${post.id}`}
                          >
                            <i className="fas fa-eye mr-2"></i>
                            Preview
                          </Button>
                          <Button 
                            size="sm"
                            onClick={() => rewriteMutation.mutate(post.id)}
                            disabled={rewriteMutation.isPending}
                            data-testid={`button-rewrite-${post.id}`}
                          >
                            <i className="fas fa-brain mr-2"></i>
                            AI Rewrite
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}

            {/* Processing Posts */}
            {processingPosts.map((post) => {
              const source = sources.find(s => s.id === post.sourceId);
              return (
                <Card key={post.id} className="border-chart-3 bg-chart-3/5">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-foreground">{post.originalTitle}</h4>
                          <StatusBadge type="warning">Processing</StatusBadge>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                          <span><i className="fas fa-globe mr-1"></i> {source?.name}</span>
                          <span><i className="fas fa-brain mr-1"></i> AI Rewriting...</span>
                        </div>
                        <Progress value={67} className="w-full" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Rewritten Posts */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <i className="fas fa-check-circle text-primary"></i>
            Step 3 & 4: Review & Send to Blogger ({readyPosts.length} Ready)
          </h3>
          <div className="space-y-3">
            {readyPosts.length === 0 ? (
              <div className="text-center py-8">
                <i className="fas fa-check-circle text-4xl text-muted-foreground mb-4"></i>
                <p className="text-muted-foreground">No rewritten posts ready to send</p>
              </div>
            ) : (
              readyPosts.map((rewrittenPost) => {
                const originalPost = scrapedPosts.find(p => p.id === rewrittenPost.originalPostId);
                const source = sources.find(s => s.id === originalPost?.sourceId);
                return (
                  <Card key={rewrittenPost.id} className="border-chart-2 bg-chart-2/5">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="font-semibold text-foreground">{rewrittenPost.rewrittenTitle}</h4>
                            <StatusBadge type="success">Ready to Send</StatusBadge>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                            <span><i className="fas fa-globe mr-1"></i> {source?.name}</span>
                            <span><i className="fas fa-brain mr-1"></i> Rewritten by Gemini AI</span>
                            <span><i className="fas fa-align-left mr-1"></i> {rewrittenPost.wordCount} words</span>
                            {rewrittenPost.similarity && (
                              <span className="text-chart-2">
                                {Math.round((1 - rewrittenPost.similarity) * 100)}% similarity reduction
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {rewrittenPost.rewrittenContent.replace(/<[^>]*>/g, '').substring(0, 200)}...
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => originalPost && setComparePost({ original: originalPost, rewritten: rewrittenPost })}
                            data-testid={`button-compare-${rewrittenPost.id}`}
                          >
                            <i className="fas fa-code-compare mr-2"></i>
                            Compare
                          </Button>
                          <Select onValueChange={(bloggerAccountId) => 
                            sendToBloggerMutation.mutate({ 
                              rewrittenPostId: rewrittenPost.id, 
                              bloggerAccountId 
                            })
                          }>
                            <SelectTrigger className="w-auto" data-testid={`select-blogger-${rewrittenPost.id}`}>
                              <SelectValue placeholder="Send to Blogger" />
                            </SelectTrigger>
                            <SelectContent>
                              {bloggerAccounts.map(account => (
                                <SelectItem key={account.id} value={account.id}>
                                  {account.blogName}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Preview Modal */}
      <Dialog open={!!previewPost} onOpenChange={() => setPreviewPost(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Content Preview</DialogTitle>
          </DialogHeader>
          {previewPost && (
            <div>
              <div className="mb-4">
                <h4 className="text-2xl font-bold text-foreground mb-2">{previewPost.originalTitle}</h4>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span><i className="fas fa-globe mr-1"></i> {sources.find(s => s.id === previewPost.sourceId)?.name}</span>
                  <span><i className="fas fa-align-left mr-1"></i> {previewPost.wordCount} words</span>
                  <span><i className="fas fa-image mr-1"></i> {previewPost.images.length} images</span>
                </div>
              </div>
              <div 
                className="border border-border rounded-lg p-4 bg-muted/30 max-h-96 overflow-y-auto prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: previewPost.originalContent }}
              />
              <div className="flex justify-end gap-3 mt-4">
                <Button variant="outline" onClick={() => setPreviewPost(null)}>
                  Close
                </Button>
                <Button onClick={() => {
                  rewriteMutation.mutate(previewPost.id);
                  setPreviewPost(null);
                }}>
                  <i className="fas fa-brain mr-2"></i>
                  Send to AI Rewriter
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Compare Modal */}
      <Dialog open={!!comparePost} onOpenChange={() => setComparePost(null)}>
        <DialogContent className="max-w-6xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Compare Original vs Rewritten</DialogTitle>
          </DialogHeader>
          {comparePost && (
            <div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-foreground">Original Content</h4>
                    <span className="text-xs bg-muted px-2 py-1 rounded">
                      {comparePost.original.wordCount} words
                    </span>
                  </div>
                  <div 
                    className="border border-border rounded-lg p-4 bg-muted/30 h-96 overflow-y-auto prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: comparePost.original.originalContent }}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-foreground">Rewritten Content</h4>
                    <div className="flex items-center gap-2">
                      {comparePost.rewritten.similarity && (
                        <span className="text-xs bg-chart-2/20 text-chart-2 px-2 py-1 rounded">
                          {Math.round((1 - comparePost.rewritten.similarity) * 100)}% different
                        </span>
                      )}
                      <span className="text-xs bg-muted px-2 py-1 rounded">
                        {comparePost.rewritten.wordCount} words
                      </span>
                    </div>
                  </div>
                  <div 
                    className="border border-chart-2 rounded-lg p-4 bg-chart-2/5 h-96 overflow-y-auto prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: comparePost.rewritten.rewrittenContent }}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={() => setComparePost(null)}>
                  Close
                </Button>
                <Button variant="secondary" onClick={() => {
                  rewriteMutation.mutate(comparePost.original.id);
                  setComparePost(null);
                }}>
                  <i className="fas fa-redo mr-2"></i>
                  Rewrite Again
                </Button>
                <Select onValueChange={(bloggerAccountId) => {
                  sendToBloggerMutation.mutate({ 
                    rewrittenPostId: comparePost.rewritten.id, 
                    bloggerAccountId 
                  });
                  setComparePost(null);
                }}>
                  <SelectTrigger className="w-auto">
                    <SelectValue placeholder="Send to Blogger" />
                  </SelectTrigger>
                  <SelectContent>
                    {bloggerAccounts.map(account => (
                      <SelectItem key={account.id} value={account.id}>
                        <i className="fas fa-paper-plane mr-2"></i>
                        {account.blogName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
