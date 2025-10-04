import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import BlogSources from "@/pages/BlogSources";
import ProcessPosts from "@/pages/ProcessPosts";
import History from "@/pages/History";
import AIConfig from "@/pages/AIConfig";
import SMTPSettings from "@/pages/SMTPSettings";
import BloggerSettings from "@/pages/BloggerSettings";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/sources" component={BlogSources} />
        <Route path="/process" component={ProcessPosts} />
        <Route path="/history" component={History} />
        <Route path="/ai-config" component={AIConfig} />
        <Route path="/smtp" component={SMTPSettings} />
        <Route path="/blogger" component={BloggerSettings} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
