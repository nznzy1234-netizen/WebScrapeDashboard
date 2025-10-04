import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";

const navItems = [
  { path: "/", label: "Dashboard", icon: "fas fa-chart-line" },
  { path: "/sources", label: "Blog Sources", icon: "fas fa-globe" },
  { path: "/process", label: "Process Posts", icon: "fas fa-cogs" },
  { path: "/history", label: "History & Logs", icon: "fas fa-history" },
];

const settingsItems = [
  { path: "/ai-config", label: "Gemini AI", icon: "fas fa-brain" },
  { path: "/smtp", label: "SMTP Settings", icon: "fas fa-envelope" },
  { path: "/blogger", label: "Blogger Config", icon: "fab fa-blogger-b" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const { data: stats } = useQuery({
    queryKey: ['/api/stats'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  return (
    <div className="flex h-screen overflow-hidden" data-testid="layout-container">
      {/* Sidebar */}
      <aside className="w-64 bg-card border-r border-border flex flex-col" data-testid="sidebar">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-blog text-primary-foreground text-lg"></i>
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Blog Sync AI</h1>
              <p className="text-xs text-muted-foreground">Content Automation</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto">
          <div className="space-y-1">
            {navItems.map((item) => (
              <Link key={item.path} href={item.path}>
                <div
                  className={cn(
                    "nav-item",
                    location === item.path && "active"
                  )}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <i className={`${item.icon} w-5`}></i>
                  <span>{item.label}</span>
                </div>
              </Link>
            ))}
            
            <div className="pt-4 mt-4 border-t border-border">
              <p className="px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Settings
              </p>
              {settingsItems.map((item) => (
                <Link key={item.path} href={item.path}>
                  <div
                    className={cn(
                      "nav-item",
                      location === item.path && "active"
                    )}
                    data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <i className={`${item.icon} w-5`}></i>
                    <span>{item.label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-border">
          <div className="bg-muted rounded-lg p-3" data-testid="system-status">
            <div className="flex items-center gap-2 mb-2">
              <i className="fas fa-server text-chart-1 text-sm"></i>
              <span className="text-xs font-medium">System Status</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">SMTP</span>
                <span className="text-chart-2 font-medium">Connected</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Gemini AI</span>
                <span className="text-chart-2 font-medium">Active</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto" data-testid="main-content">
        {children}
      </main>
    </div>
  );
}
