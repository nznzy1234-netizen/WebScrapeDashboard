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
import type { BloggerAccount, InsertBloggerAccount } from "@shared/schema";

export default function BloggerSettings() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BloggerAccount | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: accounts = [], isLoading } = useQuery<BloggerAccount[]>({
    queryKey: ['/api/blogger-accounts'],
  });

  const createAccountMutation = useMutation({
    mutationFn: (data: InsertBloggerAccount) => apiRequest('POST', '/api/blogger-accounts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blogger-accounts'] });
      setIsAddModalOpen(false);
      toast({ title: "Blogger account added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add Blogger account", variant: "destructive" });
    },
  });

  const updateAccountMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<BloggerAccount> }) => 
      apiRequest('PUT', `/api/blogger-accounts/${id}`, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blogger-accounts'] });
      setEditingAccount(null);
      toast({ title: "Blogger account updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update Blogger account", variant: "destructive" });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/blogger-accounts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/blogger-accounts'] });
      toast({ title: "Blogger account deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete Blogger account", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const secretEmail = formData.get('secretEmail') as string;
    if (!secretEmail.endsWith('@blogger.com')) {
      toast({ 
        title: "Invalid email address", 
        description: "Secret email must end with @blogger.com",
        variant: "destructive"
      });
      return;
    }
    
    const data: InsertBloggerAccount = {
      blogName: formData.get('blogName') as string,
      blogUrl: formData.get('blogUrl') as string,
      secretEmail,
      publishMode: formData.get('publishMode') as 'draft' | 'publish',
      isActive: true,
    };

    if (editingAccount) {
      updateAccountMutation.mutate({ id: editingAccount.id, updates: data });
    } else {
      createAccountMutation.mutate(data);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({ title: "Copied to clipboard" });
    });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8" data-testid="blogger-settings-page">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">Blogger Configuration</h2>
        <p className="text-muted-foreground">Configure Blogger publishing settings and secret email addresses</p>
      </div>

      <div className="max-w-3xl space-y-6">
        {/* Important Notice */}
        <Card className="bg-chart-3/10 border-chart-3">
          <CardContent className="p-6">
            <div className="flex gap-3">
              <i className="fas fa-info-circle text-chart-3 text-xl flex-shrink-0 mt-0.5"></i>
              <div>
                <h4 className="text-sm font-semibold text-foreground mb-2">About Post by Email</h4>
                <div className="text-sm text-foreground space-y-1">
                  <p>• Blogger provides a secret email address (username.secretword@blogger.com) for email publishing</p>
                  <p>• Keep this address private - anyone with it can post to your blog</p>
                  <p>• Configure in Blogger: Settings → Email → Post by email</p>
                  <p>• Email subject becomes post title, body becomes content</p>
                  <p>• Note: Labels/tags cannot be set via email - add them manually after publishing</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Blogger Accounts */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <i className="fab fa-blogger-b text-primary"></i>
                Blogger Accounts
              </h3>
              <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="button-add-account">
                    <i className="fas fa-plus mr-2"></i>
                    Add Account
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Blogger Account</DialogTitle>
                  </DialogHeader>
                  <BloggerAccountForm 
                    onSubmit={handleSubmit}
                    isLoading={createAccountMutation.isPending}
                    account={null}
                  />
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-4">
              {accounts.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fab fa-blogger-b text-4xl text-muted-foreground mb-4"></i>
                  <h3 className="text-lg font-semibold text-foreground mb-2">No Blogger accounts configured</h3>
                  <p className="text-muted-foreground mb-4">Add your first Blogger account to start publishing</p>
                  <Button onClick={() => setIsAddModalOpen(true)}>
                    <i className="fas fa-plus mr-2"></i>
                    Add Your First Account
                  </Button>
                </div>
              ) : (
                accounts.map((account) => (
                  <Card key={account.id} className="border">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground mb-1">{account.blogName}</h4>
                          <p className="text-sm text-muted-foreground">{account.blogUrl}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => setEditingAccount(account)}
                            data-testid={`button-edit-${account.id}`}
                          >
                            <i className="fas fa-edit"></i>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => deleteAccountMutation.mutate(account.id)}
                            className="text-destructive hover:text-destructive"
                            data-testid={`button-delete-${account.id}`}
                          >
                            <i className="fas fa-trash"></i>
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-muted-foreground">Secret Email:</span>
                          <div className="flex items-center gap-2 mt-1">
                            <code className="bg-muted px-2 py-1 rounded flex-1 truncate">
                              {account.secretEmail}
                            </code>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => copyToClipboard(account.secretEmail)}
                              data-testid={`button-copy-${account.id}`}
                            >
                              <i className="fas fa-copy"></i>
                            </Button>
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Publish Mode:</span>
                          <div className="mt-1">
                            <StatusBadge type={account.publishMode === 'publish' ? "success" : "warning"}>
                              {account.publishMode === 'publish' ? 'Publish Immediately' : 'Draft'}
                            </StatusBadge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Setup Instructions */}
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <i className="fas fa-book text-primary"></i>
              Setup Instructions
            </h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-primary">1</span>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">Access Blogger Settings</h4>
                  <p className="text-sm text-muted-foreground">Go to your Blogger dashboard → Settings → Email</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-primary">2</span>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">Find "Post by email"</h4>
                  <p className="text-sm text-muted-foreground">Look for the "Post using email" section</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-primary">3</span>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">Create Secret Address</h4>
                  <p className="text-sm text-muted-foreground">Click "Generate" or enter a custom secret word to create your email address</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-primary">4</span>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">Choose Publishing Mode</h4>
                  <p className="text-sm text-muted-foreground">Select "Publish immediately" or "Save as draft" (recommended for review)</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-primary">5</span>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-1">Add to Blog Sync AI</h4>
                  <p className="text-sm text-muted-foreground">Copy the secret email address and add it using the "Add Account" button above</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Modal */}
      <Dialog open={!!editingAccount} onOpenChange={() => setEditingAccount(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Blogger Account</DialogTitle>
          </DialogHeader>
          <BloggerAccountForm 
            onSubmit={handleSubmit}
            isLoading={updateAccountMutation.isPending}
            account={editingAccount}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BloggerAccountForm({ 
  onSubmit, 
  isLoading, 
  account 
}: { 
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading: boolean;
  account: BloggerAccount | null;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4" data-testid="blogger-account-form">
      <div>
        <Label htmlFor="blogName">Blog Name</Label>
        <Input 
          id="blogName"
          name="blogName"
          defaultValue={account?.blogName}
          placeholder="My Blog"
          required
          data-testid="input-blog-name"
        />
      </div>
      
      <div>
        <Label htmlFor="blogUrl">Blog URL</Label>
        <Input 
          id="blogUrl"
          name="blogUrl"
          type="url"
          defaultValue={account?.blogUrl}
          placeholder="myblog.blogspot.com"
          required
          data-testid="input-blog-url"
        />
      </div>

      <div>
        <Label htmlFor="secretEmail">Secret Email Address</Label>
        <Input 
          id="secretEmail"
          name="secretEmail"
          type="email"
          defaultValue={account?.secretEmail}
          placeholder="username.secretword@blogger.com"
          required
          data-testid="input-secret-email"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Find this in Blogger → Settings → Email → Post by email
        </p>
      </div>

      <div>
        <Label htmlFor="publishMode">Publishing Mode</Label>
        <Select name="publishMode" defaultValue={account?.publishMode || "draft"}>
          <SelectTrigger data-testid="select-publish-mode">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">Save as Draft (Recommended)</SelectItem>
            <SelectItem value="publish">Publish Immediately</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading} data-testid="button-save-account">
          {isLoading ? (
            <i className="fas fa-spinner fa-spin mr-2"></i>
          ) : (
            <i className="fas fa-save mr-2"></i>
          )}
          {account ? 'Update Account' : 'Save Account'}
        </Button>
      </div>
    </form>
  );
}
