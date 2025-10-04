import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";

interface DashboardStats {
  activeSources: number;
  postsThisMonth: number;
  pendingPosts: number;
  failedPosts: number;
  recentActivity: any[];
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ['/api/stats'],
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-48 mb-2"></div>
          <div className="h-4 bg-muted rounded w-96 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-muted rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8" data-testid="dashboard-page">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">Dashboard</h2>
        <p className="text-muted-foreground">Overview of your content automation pipeline</p>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-chart-1/10 rounded-lg flex items-center justify-center">
                <i className="fas fa-globe text-chart-1 text-xl"></i>
              </div>
              <StatusBadge type="success">Active</StatusBadge>
            </div>
            <p className="text-2xl font-bold text-foreground mb-1" data-testid="active-sources-count">
              {stats?.activeSources || 0}
            </p>
            <p className="text-sm text-muted-foreground">Source Blogs</p>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-chart-2/10 rounded-lg flex items-center justify-center">
                <i className="fas fa-check-circle text-chart-2 text-xl"></i>
              </div>
              <StatusBadge type="info">This month</StatusBadge>
            </div>
            <p className="text-2xl font-bold text-foreground mb-1" data-testid="posts-this-month">
              {stats?.postsThisMonth || 0}
            </p>
            <p className="text-sm text-muted-foreground">Posts Published</p>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-chart-3/10 rounded-lg flex items-center justify-center">
                <i className="fas fa-clock text-chart-3 text-xl"></i>
              </div>
              <StatusBadge type="warning">Pending</StatusBadge>
            </div>
            <p className="text-2xl font-bold text-foreground mb-1" data-testid="pending-posts">
              {stats?.pendingPosts || 0}
            </p>
            <p className="text-sm text-muted-foreground">Posts in Queue</p>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="w-12 h-12 bg-chart-5/10 rounded-lg flex items-center justify-center">
                <i className="fas fa-exclamation-triangle text-chart-5 text-xl"></i>
              </div>
              <StatusBadge type="error">Needs attention</StatusBadge>
            </div>
            <p className="text-2xl font-bold text-foreground mb-1" data-testid="failed-posts">
              {stats?.failedPosts || 0}
            </p>
            <p className="text-sm text-muted-foreground">Failed Posts</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <i className="fas fa-activity text-primary"></i>
              Recent Activity
            </h3>
            <div className="space-y-4">
              {stats?.recentActivity?.length ? (
                stats.recentActivity.slice(0, 5).map((activity, index) => (
                  <div key={activity.id || index} className="flex items-start gap-3 pb-4 border-b border-border last:border-0 last:pb-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      activity.status === 'sent' ? 'bg-chart-2/10' :
                      activity.status === 'error' ? 'bg-chart-5/10' :
                      'bg-chart-1/10'
                    }`}>
                      <i className={`text-xs ${
                        activity.status === 'sent' ? 'fas fa-check text-chart-2' :
                        activity.status === 'error' ? 'fas fa-times text-chart-5' :
                        'fas fa-brain text-chart-1'
                      }`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {activity.status === 'sent' ? 'Successfully published: ' : 
                         activity.status === 'error' ? 'Failed to publish: ' :
                         'Processing: '}
                        "{activity.finalTitle}"
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        From {new URL(activity.sourceUrl).hostname} • {new Date(activity.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No recent activity</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <i className="fas fa-globe text-primary"></i>
              Quick Actions
            </h3>
            <div className="grid grid-cols-1 gap-3">
              <Button className="w-full justify-start" data-testid="button-process-posts">
                <i className="fas fa-play mr-2"></i>
                Process New Posts
              </Button>
              <Button variant="outline" className="w-full justify-start" data-testid="button-add-source">
                <i className="fas fa-plus mr-2"></i>
                Add Blog Source
              </Button>
              <Button variant="outline" className="w-full justify-start" data-testid="button-test-smtp">
                <i className="fas fa-paper-plane mr-2"></i>
                Test SMTP
              </Button>
              <Button variant="outline" className="w-full justify-start" data-testid="button-view-logs">
                <i className="fas fa-file-alt mr-2"></i>
                View Full Logs
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
