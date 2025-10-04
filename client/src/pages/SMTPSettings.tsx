import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { SMTPConfig, InsertSMTPConfig } from "@shared/schema";

export default function SMTPSettings() {
  const [testEmail, setTestEmail] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: configs = [], isLoading } = useQuery<SMTPConfig[]>({
    queryKey: ['/api/smtp-configs'],
  });

  const activeConfig = configs.find(config => config.isActive);

  const saveConfigMutation = useMutation({
    mutationFn: (data: InsertSMTPConfig) => 
      activeConfig 
        ? apiRequest('PUT', `/api/smtp-configs/${activeConfig.id}`, data)
        : apiRequest('POST', '/api/smtp-configs', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/smtp-configs'] });
      toast({ title: "SMTP configuration saved successfully" });
    },
    onError: () => {
      toast({ title: "Failed to save SMTP configuration", variant: "destructive" });
    },
  });

  const testSMTPMutation = useMutation({
    mutationFn: (data: { host: string; port: number; secure: boolean; user: string; pass: string; testEmail: string }) => 
      apiRequest('POST', '/api/smtp-configs/test', data),
    onSuccess: () => {
      toast({ title: "Test email sent successfully" });
    },
    onError: (error) => {
      toast({ title: "SMTP test failed", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const data: InsertSMTPConfig = {
      host: formData.get('host') as string,
      port: parseInt(formData.get('port') as string),
      secure: formData.get('secure') === 'on',
      user: formData.get('user') as string,
      pass: formData.get('pass') as string,
      fromName: (formData.get('fromName') as string) || undefined,
      rateLimit: parseInt(formData.get('rateLimit') as string) || 50,
      retryAttempts: parseInt(formData.get('retryAttempts') as string) || 3,
      retryDelay: parseInt(formData.get('retryDelay') as string) || 60,
      isActive: true,
    };

    saveConfigMutation.mutate(data);
  };

  const handleTestSMTP = () => {
    const form = document.getElementById('smtp-form') as HTMLFormElement;
    const formData = new FormData(form);

    if (!testEmail) {
      toast({ title: "Please enter a test email address", variant: "destructive" });
      return;
    }

    const data = {
      host: formData.get('host') as string,
      port: parseInt(formData.get('port') as string),
      secure: formData.get('secure') === 'on',
      user: formData.get('user') as string,
      pass: formData.get('pass') as string,
      testEmail,
    };

    testSMTPMutation.mutate(data);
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
    <div className="p-8" data-testid="smtp-settings-page">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">SMTP Settings</h2>
        <p className="text-muted-foreground">Configure email server for sending posts to Blogger</p>
      </div>

      <div className="max-w-3xl space-y-6">
        <form id="smtp-form" onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <i className="fas fa-server text-primary"></i>
                SMTP Server Configuration
              </h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="host">SMTP Host</Label>
                    <Input 
                      id="host"
                      name="host"
                      defaultValue={activeConfig?.host}
                      placeholder="smtp.gmail.com"
                      required
                      data-testid="input-smtp-host"
                    />
                  </div>
                  <div>
                    <Label htmlFor="port">Port</Label>
                    <Select name="port" defaultValue={activeConfig?.port?.toString() || "587"}>
                      <SelectTrigger data-testid="select-smtp-port">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="587">587 (TLS)</SelectItem>
                        <SelectItem value="465">465 (SSL)</SelectItem>
                        <SelectItem value="25">25 (Unencrypted)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="user">Email Address</Label>
                  <Input 
                    id="user"
                    name="user"
                    type="email"
                    defaultValue={activeConfig?.user}
                    placeholder="your-email@gmail.com"
                    required
                    data-testid="input-smtp-user"
                  />
                </div>

                <div>
                  <Label htmlFor="pass">Password / App Password</Label>
                  <Input 
                    id="pass"
                    name="pass"
                    type="password"
                    defaultValue={activeConfig?.pass}
                    placeholder="••••••••••••••••"
                    required
                    data-testid="input-smtp-password"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    For Gmail, use an{" "}
                    <a href="https://support.google.com/accounts/answer/185833" target="_blank" rel="noopener noreferrer" className="text-chart-1 hover:underline">
                      App Password
                    </a>{" "}
                    instead of your regular password
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="secure" 
                    name="secure"
                    defaultChecked={activeConfig?.secure ?? true}
                    data-testid="checkbox-use-tls"
                  />
                  <Label htmlFor="secure" className="cursor-pointer">Use TLS/SSL</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <i className="fas fa-sliders-h text-primary"></i>
                Email Settings
              </h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="fromName">From Name</Label>
                  <Input 
                    id="fromName"
                    name="fromName"
                    defaultValue={activeConfig?.fromName}
                    placeholder="Blog Sync AI"
                    data-testid="input-from-name"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Display name for sent emails</p>
                </div>

                <div>
                  <Label htmlFor="rateLimit">Rate Limit (emails per hour)</Label>
                  <Input 
                    id="rateLimit"
                    name="rateLimit"
                    type="number"
                    defaultValue={activeConfig?.rateLimit || 50}
                    data-testid="input-rate-limit"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Prevent hitting SMTP limits</p>
                </div>

                <div>
                  <Label htmlFor="retryAttempts">Retry Attempts on Failure</Label>
                  <Input 
                    id="retryAttempts"
                    name="retryAttempts"
                    type="number"
                    defaultValue={activeConfig?.retryAttempts || 3}
                    data-testid="input-retry-attempts"
                  />
                </div>

                <div>
                  <Label htmlFor="retryDelay">Delay Between Retries (seconds)</Label>
                  <Input 
                    id="retryDelay"
                    name="retryDelay"
                    type="number"
                    defaultValue={activeConfig?.retryDelay || 60}
                    data-testid="input-retry-delay"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <i className="fas fa-vial text-primary"></i>
                Test SMTP Connection
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Send a test email to verify your SMTP configuration is working correctly.
              </p>
              <div className="flex gap-3">
                <Input 
                  type="email"
                  className="flex-1"
                  placeholder="test@example.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  data-testid="input-test-email"
                />
                <Button 
                  type="button"
                  onClick={handleTestSMTP}
                  disabled={testSMTPMutation.isPending}
                  data-testid="button-send-test"
                >
                  {testSMTPMutation.isPending ? (
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                  ) : (
                    <i className="fas fa-paper-plane mr-2"></i>
                  )}
                  Send Test Email
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button 
              type="submit"
              disabled={saveConfigMutation.isPending}
              data-testid="button-save-smtp"
            >
              {saveConfigMutation.isPending ? (
                <i className="fas fa-spinner fa-spin mr-2"></i>
              ) : (
                <i className="fas fa-save mr-2"></i>
              )}
              Save Configuration
            </Button>
            <Button type="button" variant="outline" data-testid="button-cancel">
              <i className="fas fa-times mr-2"></i>
              Cancel
            </Button>
          </div>
        </form>

        {/* Gmail Setup Guide */}
        <Card className="bg-chart-1/10 border-chart-1">
          <CardContent className="p-6">
            <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <i className="fab fa-google text-chart-1"></i>
              Gmail Setup Guide
            </h4>
            <ol className="text-sm space-y-2 text-foreground list-decimal list-inside">
              <li>Enable 2-Factor Authentication on your Google Account</li>
              <li>
                Go to{" "}
                <a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer" className="text-chart-1 hover:underline">
                  Google Account → Security → App Passwords
                </a>
              </li>
              <li>Create a new App Password for "Mail"</li>
              <li>Use the 16-character password in the configuration above</li>
              <li>Use smtp.gmail.com:587 (TLS) as your SMTP settings</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
