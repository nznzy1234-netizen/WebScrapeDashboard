import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { BlogSource, InsertBlogSource } from "@shared/schema";

export default function BlogSources() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<BlogSource | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sources = [], isLoading } = useQuery<BlogSource[]>({
    queryKey: ['/api/blog-sources'],
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertBlogSource) => apiRequest('POST', '/api/blog-sources', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blog-sources'] });
      setIsAddModalOpen(false);
      toast({ title: "Blog source added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add blog source", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<BlogSource> }) => 
      apiRequest('PUT', `/api/blog-sources/${id}`, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blog-sources'] });
      setEditingSource(null);
      toast({ title: "Blog source updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update blog source", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/blog-sources/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blog-sources'] });
      toast({ title: "Blog source deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete blog source", variant: "destructive" });
    },
  });

  const testScrapeMutation = useMutation({
    mutationFn: (id: string) => apiRequest('POST', `/api/blog-sources/${id}/test`),
    onSuccess: (response) => {
      toast({ title: "Test scraping successful", description: `Found sample content` });
    },
    onError: () => {
      toast({ title: "Test scraping failed", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const data: InsertBlogSource = {
      name: formData.get('name') as string,
      url: formData.get('url') as string,
      method: formData.get('method') as 'cheerio' | 'puppeteer',
      selectors: {
        title: formData.get('titleSelector') as string,
        content: formData.get('contentSelector') as string,
        images: formData.get('imageSelector') as string || undefined,
      },
      isActive: true,
    };

    if (editingSource) {
      updateMutation.mutate({ id: editingSource.id, updates: data });
    } else {
      createMutation.mutate(data);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8" data-testid="blog-sources-page">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">Blog Sources</h2>
          <p className="text-muted-foreground">Manage your content source blogs and scraping configuration</p>
        </div>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-source">
              <i className="fas fa-plus mr-2"></i>
              Add Blog Source
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Blog Source</DialogTitle>
            </DialogHeader>
            <BlogSourceForm 
              onSubmit={handleSubmit}
              isLoading={createMutation.isPending}
              source={null}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {sources.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <i className="fas fa-globe text-4xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-semibold text-foreground mb-2">No blog sources configured</h3>
              <p className="text-muted-foreground mb-4">Add your first blog source to start scraping content</p>
              <Button onClick={() => setIsAddModalOpen(true)}>
                <i className="fas fa-plus mr-2"></i>
                Add Your First Source
              </Button>
            </CardContent>
          </Card>
        ) : (
          sources.map((source) => (
            <Card key={source.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-foreground">{source.name}</h3>
                      <StatusBadge type={source.isActive ? "success" : "error"}>
                        <i className="fas fa-circle text-xs mr-1"></i>
                        {source.isActive ? "Active" : "Inactive"}
                      </StatusBadge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{source.url}</p>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs bg-muted px-2 py-1 rounded">
                        Method: {source.method}
                      </span>
                      {source.lastScraped && (
                        <span className="text-xs bg-muted px-2 py-1 rounded">
                          Last scraped: {new Date(source.lastScraped).toLocaleString()}
                        </span>
                      )}
                      <span className="text-xs bg-muted px-2 py-1 rounded">
                        Posts found: {source.postsFound}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setEditingSource(source)}
                      data-testid={`button-edit-${source.id}`}
                    >
                      <i className="fas fa-edit"></i>
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => testScrapeMutation.mutate(source.id)}
                      disabled={testScrapeMutation.isPending}
                      data-testid={`button-test-${source.id}`}
                    >
                      <i className="fas fa-vial"></i>
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => deleteMutation.mutate(source.id)}
                      className="text-destructive hover:text-destructive"
                      data-testid={`button-delete-${source.id}`}
                    >
                      <i className="fas fa-trash"></i>
                    </Button>
                  </div>
                </div>
                
                <div className="border-t border-border pt-4">
                  <details className="cursor-pointer">
                    <summary className="text-sm font-medium text-foreground mb-3">CSS Selectors Configuration</summary>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pl-4">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1">Title Selector</p>
                        <code className="text-xs bg-muted px-2 py-1 rounded block">{source.selectors.title}</code>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1">Content Selector</p>
                        <code className="text-xs bg-muted px-2 py-1 rounded block">{source.selectors.content}</code>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1">Image Selector</p>
                        <code className="text-xs bg-muted px-2 py-1 rounded block">
                          {source.selectors.images || 'img'}
                        </code>
                      </div>
                    </div>
                  </details>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Edit Modal */}
      <Dialog open={!!editingSource} onOpenChange={() => setEditingSource(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Blog Source</DialogTitle>
          </DialogHeader>
          <BlogSourceForm 
            onSubmit={handleSubmit}
            isLoading={updateMutation.isPending}
            source={editingSource}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BlogSourceForm({ 
  onSubmit, 
  isLoading, 
  source 
}: { 
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading: boolean;
  source: BlogSource | null;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4" data-testid="blog-source-form">
      <div>
        <Label htmlFor="name">Blog Name</Label>
        <Input 
          id="name"
          name="name"
          defaultValue={source?.name}
          placeholder="e.g., TechBlog"
          required
          data-testid="input-blog-name"
        />
      </div>
      
      <div>
        <Label htmlFor="url">Blog URL</Label>
        <Input 
          id="url"
          name="url"
          type="url"
          defaultValue={source?.url}
          placeholder="https://example.com/blog"
          required
          data-testid="input-blog-url"
        />
      </div>

      <div>
        <Label htmlFor="method">Scraping Method</Label>
        <Select name="method" defaultValue={source?.method || "cheerio"}>
          <SelectTrigger data-testid="select-scraping-method">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cheerio">Cheerio (Static HTML)</SelectItem>
            <SelectItem value="puppeteer">Puppeteer (Dynamic JS)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border-t border-border pt-4">
        <h4 className="text-sm font-semibold text-foreground mb-3">CSS Selectors</h4>
        <div className="space-y-3">
          <div>
            <Label htmlFor="titleSelector">Title Selector</Label>
            <Input 
              id="titleSelector"
              name="titleSelector"
              defaultValue={source?.selectors.title}
              placeholder="h1.post-title"
              required
              data-testid="input-title-selector"
            />
          </div>
          
          <div>
            <Label htmlFor="contentSelector">Content Selector</Label>
            <Input 
              id="contentSelector"
              name="contentSelector"
              defaultValue={source?.selectors.content}
              placeholder=".post-content"
              required
              data-testid="input-content-selector"
            />
          </div>
          
          <div>
            <Label htmlFor="imageSelector">Image Selector (optional)</Label>
            <Input 
              id="imageSelector"
              name="imageSelector"
              defaultValue={source?.selectors.images}
              placeholder=".post-content img"
              data-testid="input-image-selector"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading} data-testid="button-save-source">
          {isLoading ? (
            <i className="fas fa-spinner fa-spin mr-2"></i>
          ) : (
            <i className="fas fa-save mr-2"></i>
          )}
          {source ? 'Update Source' : 'Save Source'}
        </Button>
      </div>
    </form>
  );
}
