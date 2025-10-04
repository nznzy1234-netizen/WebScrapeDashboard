import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { AIConfig, InsertAIConfig } from "@shared/schema";

const defaultSystemPrompt = `You are a professional content rewriter. Your task is to rewrite the provided content while maintaining its core meaning and value. Follow these guidelines:

1. Preserve all factual information and key points
2. Use natural, human-like language - avoid AI-typical phrases
3. Restructure sentences and paragraphs for better flow
4. Replace words with appropriate synonyms where suitable
5. Maintain the original tone and style
6. Do not add new information or opinions
7. Keep the approximate length similar to the original`;

const defaultUserPromptTemplate = `Please rewrite the following content with {{intensity}} intensity, using a {{tone}} tone and {{formality}} formality level. Target language: {{language}}.

Original Content:
{{content}}

Rewritten Content:`;

export default function AIConfig() {
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testContent, setTestContent] = useState("This is a test content for AI rewriting.");
  const [testResult, setTestResult] = useState("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: configs = [], isLoading } = useQuery<AIConfig[]>({
    queryKey: ['/api/ai-configs'],
  });

  const activeConfig = configs.find(config => config.isActive);

  const createConfigMutation = useMutation({
    mutationFn: (data: InsertAIConfig) => apiRequest('POST', '/api/ai-configs', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai-configs'] });
      toast({ title: "AI configuration saved successfully" });
    },
    onError: () => {
      toast({ title: "Failed to save AI configuration", variant: "destructive" });
    },
  });

  const updateConfigMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<AIConfig> }) => 
      apiRequest('PUT', `/api/ai-configs/${id}`, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ai-configs'] });
      toast({ title: "AI configuration updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update AI configuration", variant: "destructive" });
    },
  });

  const testAIMutation = useMutation({
    mutationFn: (data: { apiKey: string; model: string; testContent: string }) => 
      apiRequest('POST', '/api/ai-configs/test', data),
    onSuccess: (response: any) => {
      setTestResult(response.result);
      toast({ title: "AI test successful" });
    },
    onError: (error) => {
      toast({ title: "AI test failed", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const data: InsertAIConfig = {
      name: formData.get('name') as string,
      apiKey: formData.get('apiKey') as string,
      model: formData.get('model') as string,
      endpoint: (formData.get('endpoint') as string) || undefined,
      settings: {
        temperature: parseFloat(formData.get('temperature') as string) || 0.7,
        maxTokens: parseInt(formData.get('maxTokens') as string) || 4096,
        topP: parseFloat(formData.get('topP') as string) || 0.95,
        topK: parseInt(formData.get('topK') as string) || 40,
      },
      rewriteSettings: {
        intensity: formData.get('intensity') as any || 'medium',
        tone: formData.get('tone') as any || 'professional',
        formality: formData.get('formality') as any || 'semi-formal',
        language: formData.get('language') as string || 'en',
      },
      systemPrompt: formData.get('systemPrompt') as string,
      userPromptTemplate: formData.get('userPromptTemplate') as string,
      isActive: true,
    };

    if (activeConfig) {
      updateConfigMutation.mutate({ id: activeConfig.id, updates: data });
    } else {
      createConfigMutation.mutate(data);
    }
  };

  const handleTestAI = () => {
    const apiKey = (document.getElementById('apiKey') as HTMLInputElement)?.value;
    const model = (document.getElementById('model') as HTMLSelectElement)?.value;
    
    if (!apiKey || !model) {
      toast({ title: "Please fill in API key and model", variant: "destructive" });
      return;
    }

    testAIMutation.mutate({ apiKey, model, testContent });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="h-32 bg-muted rounded"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8" data-testid="ai-config-page">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">Gemini AI Configuration</h2>
        <p className="text-muted-foreground">Configure AI rewriting settings and prompt customization</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* API Configuration */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <i className="fas fa-key text-primary"></i>
                API Configuration
              </h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Configuration Name</Label>
                  <Input 
                    id="name"
                    name="name"
                    defaultValue={activeConfig?.name || "Gemini Config"}
                    placeholder="My Gemini Configuration"
                    required
                    data-testid="input-config-name"
                  />
                </div>
                <div>
                  <Label htmlFor="apiKey">Gemini API Key</Label>
                  <Input 
                    id="apiKey"
                    name="apiKey"
                    type="password" 
                    defaultValue={activeConfig?.apiKey}
                    placeholder="AIzaSy..."
                    required
                    data-testid="input-api-key"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Get your API key from{" "}
                    <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-chart-1 hover:underline">
                      Google AI Studio
                    </a>
                  </p>
                </div>
                <div>
                  <Label htmlFor="model">Model</Label>
                  <Select name="model" defaultValue={activeConfig?.model || "gemini-2.5-flash"}>
                    <SelectTrigger data-testid="select-model">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gemini-2.5-flash">gemini-2.5-flash</SelectItem>
                      <SelectItem value="gemini-2.5-pro">gemini-2.5-pro</SelectItem>
                      <SelectItem value="gemini-pro">gemini-pro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="endpoint">API Endpoint (optional)</Label>
                  <Input 
                    id="endpoint"
                    name="endpoint"
                    type="url"
                    defaultValue={activeConfig?.endpoint}
                    placeholder="https://generativelanguage.googleapis.com/v1beta/models"
                    data-testid="input-endpoint"
                  />
                </div>
                <Button 
                  type="button"
                  variant="outline" 
                  className="w-full"
                  onClick={handleTestAI}
                  disabled={testAIMutation.isPending}
                  data-testid="button-test-connection"
                >
                  {testAIMutation.isPending ? (
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                  ) : (
                    <i className="fas fa-vial mr-2"></i>
                  )}
                  Test API Connection
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Rewrite Settings */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <i className="fas fa-sliders-h text-primary"></i>
                Rewrite Settings
              </h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="intensity">Rewrite Intensity</Label>
                  <Select name="intensity" defaultValue={activeConfig?.rewriteSettings?.intensity || "medium"}>
                    <SelectTrigger data-testid="select-intensity">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light (30-40% changes)</SelectItem>
                      <SelectItem value="medium">Medium (50-60% changes)</SelectItem>
                      <SelectItem value="heavy">Heavy (70-80% changes)</SelectItem>
                      <SelectItem value="complete">Complete Rewrite (90%+ changes)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="tone">Tone</Label>
                  <Select name="tone" defaultValue={activeConfig?.rewriteSettings?.tone || "professional"}>
                    <SelectTrigger data-testid="select-tone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="technical">Technical</SelectItem>
                      <SelectItem value="conversational">Conversational</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="formality">Formality Level</Label>
                  <Select name="formality" defaultValue={activeConfig?.rewriteSettings?.formality || "semi-formal"}>
                    <SelectTrigger data-testid="select-formality">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="informal">Informal</SelectItem>
                      <SelectItem value="semi-formal">Semi-Formal</SelectItem>
                      <SelectItem value="formal">Formal</SelectItem>
                      <SelectItem value="academic">Academic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="language">Language</Label>
                  <Select name="language" defaultValue={activeConfig?.rewriteSettings?.language || "en"}>
                    <SelectTrigger data-testid="select-language">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pt-PT">Portuguese (PT)</SelectItem>
                      <SelectItem value="pt-BR">Portuguese (BR)</SelectItem>
                      <SelectItem value="en-US">English (US)</SelectItem>
                      <SelectItem value="en-UK">English (UK)</SelectItem>
                      <SelectItem value="es">Spanish</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Prompt Template */}
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <i className="fas fa-code text-primary"></i>
                  Custom Prompt Template
                </h3>
                <Button 
                  type="button"
                  variant="outline" 
                  size="sm"
                  onClick={() => {
                    (document.getElementById('systemPrompt') as HTMLTextAreaElement).value = defaultSystemPrompt;
                    (document.getElementById('userPromptTemplate') as HTMLTextAreaElement).value = defaultUserPromptTemplate;
                  }}
                  data-testid="button-reset-prompts"
                >
                  <i className="fas fa-undo mr-2"></i>
                  Reset to Default
                </Button>
              </div>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="systemPrompt">System Prompt</Label>
                  <Textarea 
                    id="systemPrompt"
                    name="systemPrompt"
                    rows={6}
                    defaultValue={activeConfig?.systemPrompt || defaultSystemPrompt}
                    className="font-mono text-sm"
                    data-testid="textarea-system-prompt"
                  />
                </div>
                <div>
                  <Label htmlFor="userPromptTemplate">User Prompt Template</Label>
                  <Textarea 
                    id="userPromptTemplate"
                    name="userPromptTemplate"
                    rows={4}
                    defaultValue={activeConfig?.userPromptTemplate || defaultUserPromptTemplate}
                    className="font-mono text-sm"
                    data-testid="textarea-user-prompt"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Available variables: {"{"}{"{"} intensity {"}"}{"}"}, {"{"}{"{"} tone {"}"}{"}"}, {"{"}{"{"} formality {"}"}{"}"}, {"{"}{"{"} language {"}"}{"}"}, {"{"}{"{"} content {"}"}{"}"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Advanced Options */}
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <i className="fas fa-cog text-primary"></i>
                Advanced Options
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="temperature">Temperature (0.0 - 1.0)</Label>
                  <Input 
                    id="temperature"
                    name="temperature"
                    type="number" 
                    defaultValue={activeConfig?.settings?.temperature || 0.7}
                    step="0.1" 
                    min="0" 
                    max="1"
                    data-testid="input-temperature"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Controls randomness. Higher = more creative</p>
                </div>
                <div>
                  <Label htmlFor="maxTokens">Max Output Tokens</Label>
                  <Input 
                    id="maxTokens"
                    name="maxTokens"
                    type="number" 
                    defaultValue={activeConfig?.settings?.maxTokens || 4096}
                    data-testid="input-max-tokens"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Maximum length of generated content</p>
                </div>
                <div>
                  <Label htmlFor="topP">Top P (0.0 - 1.0)</Label>
                  <Input 
                    id="topP"
                    name="topP"
                    type="number" 
                    defaultValue={activeConfig?.settings?.topP || 0.95}
                    step="0.05" 
                    min="0" 
                    max="1"
                    data-testid="input-top-p"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Nucleus sampling threshold</p>
                </div>
                <div>
                  <Label htmlFor="topK">Top K</Label>
                  <Input 
                    id="topK"
                    name="topK"
                    type="number" 
                    defaultValue={activeConfig?.settings?.topK || 40}
                    data-testid="input-top-k"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Sample from top K tokens</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-3">
          <Button 
            type="submit" 
            disabled={createConfigMutation.isPending || updateConfigMutation.isPending}
            data-testid="button-save-config"
          >
            {(createConfigMutation.isPending || updateConfigMutation.isPending) ? (
              <i className="fas fa-spinner fa-spin mr-2"></i>
            ) : (
              <i className="fas fa-save mr-2"></i>
            )}
            Save Configuration
          </Button>
          <Button 
            type="button"
            variant="outline"
            onClick={() => setIsTestModalOpen(true)}
            data-testid="button-test-rewrite"
          >
            <i className="fas fa-vial mr-2"></i>
            Test Rewrite
          </Button>
        </div>
      </form>

      {/* Test Results */}
      {testResult && (
        <Card className="mt-6">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Test Result</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Original Content</Label>
                <div className="bg-muted p-4 rounded-lg mt-2 text-sm">
                  {testContent}
                </div>
              </div>
              <div>
                <Label>Rewritten Content</Label>
                <div className="bg-chart-2/10 border border-chart-2 p-4 rounded-lg mt-2 text-sm">
                  {testResult}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
