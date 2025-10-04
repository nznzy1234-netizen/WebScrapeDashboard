import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import type { ProcessingHistory, BlogSource } from "@shared/schema";

export default function History() {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [dateFromFilter, setDateFromFilter] = useState<string>('');
  const [dateToFilter, setDateToFilter] = useState<string>('');
  const [errorDetails, setErrorDetails] = useState<ProcessingHistory | null>(null);

  const { data: history = [], isLoading } = useQuery<ProcessingHistory[]>({
    queryKey: ['/api/history'],
    refetchInterval: 30000,
  });

  const { data: sources = [] } = useQuery<BlogSource[]>({
    queryKey: ['/api/blog-sources'],
  });

  // Filter history based on current filters
  const filteredHistory = history.filter(record => {
    if (statusFilter !== 'all' && record.status !== statusFilter) return false;
    if (sourceFilter !== 'all' && !record.sourceUrl.includes(sourceFilter)) return false;
    if (dateFromFilter && new Date(record.createdAt) < new Date(dateFromFilter)) return false;
    if (dateToFilter && new Date(record.createdAt) > new Date(dateToFilter + 'T23:59:59')) return false;
    return true;
  });

  const getStatusBadgeType = (status: string) => {
    switch (status) {
      case 'sent': return 'success';
      case 'draft': return 'info';
      case 'error': return 'error';
      case 'processing': return 'warning';
      default: return 'info';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent': return 'fas fa-check-circle';
      case 'draft': return 'fas fa-file-alt';
      case 'error': return 'fas fa-times-circle';
      case 'processing': return 'fas fa-spinner fa-spin';
      default: return 'fas fa-info-circle';
    }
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
    <div className="p-8" data-testid="history-page">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold text-foreground mb-2">History & Logs</h2>
          <p className="text-muted-foreground">Complete record of all processed posts</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" data-testid="button-filter">
            <i className="fas fa-filter mr-2"></i>
            Filter
          </Button>
          <Button variant="outline" data-testid="button-export">
            <i className="fas fa-download mr-2"></i>
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="statusFilter">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger data-testid="filter-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="sourceFilter">Source Blog</Label>
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger data-testid="filter-source">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  {sources.map(source => (
                    <SelectItem key={source.id} value={source.name}>
                      {source.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="dateFrom">Date From</Label>
              <Input 
                id="dateFrom"
                type="date" 
                value={dateFromFilter}
                onChange={(e) => setDateFromFilter(e.target.value)}
                data-testid="filter-date-from"
              />
            </div>
            <div>
              <Label htmlFor="dateTo">Date To</Label>
              <Input 
                id="dateTo"
                type="date" 
                value={dateToFilter}
                onChange={(e) => setDateToFilter(e.target.value)}
                data-testid="filter-date-to"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Table */}
      <Card>
        <CardContent className="p-0">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-history text-4xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-semibold text-foreground mb-2">No processing history found</h3>
              <p className="text-muted-foreground">
                {history.length === 0 
                  ? "Start processing some posts to see the history here"
                  : "No records match your current filters"
                }
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Source URL</TableHead>
                  <TableHead>AI Provider</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHistory.map((record) => (
                  <TableRow key={record.id} data-testid={`history-row-${record.id}`}>
                    <TableCell>
                      <code className="text-xs">{record.id}</code>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="font-medium text-foreground truncate">{record.finalTitle}</p>
                        <p className="text-xs text-muted-foreground truncate">{record.originalTitle}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <a 
                        href={record.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-chart-1 hover:underline truncate max-w-xs block"
                      >
                        {new URL(record.sourceUrl).pathname}
                      </a>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs">{record.aiProvider}</span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge type={getStatusBadgeType(record.status)}>
                        <i className={`${getStatusIcon(record.status)} text-xs mr-1`}></i>
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(record.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => record.status === 'error' && setErrorDetails(record)}
                          data-testid={`button-view-${record.id}`}
                        >
                          <i className="fas fa-eye"></i>
                        </Button>
                        {record.status === 'error' && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            data-testid={`button-retry-${record.id}`}
                          >
                            <i className="fas fa-redo"></i>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          
          {/* Pagination */}
          {filteredHistory.length > 0 && (
            <div className="flex items-center justify-between p-4 border-t border-border">
              <p className="text-sm text-muted-foreground">
                Showing 1-{Math.min(10, filteredHistory.length)} of {filteredHistory.length} records
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled data-testid="button-prev-page">
                  <i className="fas fa-chevron-left"></i>
                </Button>
                <Button variant="outline" size="sm" className="bg-primary text-primary-foreground">
                  1
                </Button>
                <Button variant="outline" size="sm" disabled data-testid="button-next-page">
                  <i className="fas fa-chevron-right"></i>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error Details Modal */}
      <Dialog open={!!errorDetails} onOpenChange={() => setErrorDetails(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Error Details</DialogTitle>
          </DialogHeader>
          {errorDetails && (
            <div className="space-y-4">
              <div>
                <Label>Post ID</Label>
                <code className="text-sm bg-muted px-3 py-2 rounded block mt-1">
                  {errorDetails.id}
                </code>
              </div>
              <div>
                <Label>Title</Label>
                <p className="text-sm text-foreground mt-1">{errorDetails.finalTitle}</p>
              </div>
              <div>
                <Label>Error Type</Label>
                <StatusBadge type="error" className="mt-1">SMTP Connection Error</StatusBadge>
              </div>
              {errorDetails.errorMessage && (
                <div>
                  <Label>Error Message</Label>
                  <div className="code-preview mt-1">
                    {errorDetails.errorMessage}
                  </div>
                </div>
              )}
              <div>
                <Label>Timestamp</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  {new Date(errorDetails.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setErrorDetails(null)}>
                  Close
                </Button>
                <Button data-testid="button-retry-send">
                  <i className="fas fa-redo mr-2"></i>
                  Retry Send
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
