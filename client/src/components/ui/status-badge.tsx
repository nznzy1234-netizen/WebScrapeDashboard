import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  type: 'success' | 'error' | 'warning' | 'info';
  children: React.ReactNode;
  className?: string;
}

export function StatusBadge({ type, children, className }: StatusBadgeProps) {
  const baseClasses = "status-badge";
  
  const typeClasses = {
    success: "status-success",
    error: "status-error", 
    warning: "status-warning",
    info: "status-info"
  };

  return (
    <span 
      className={cn(baseClasses, typeClasses[type], className)}
      data-testid={`status-badge-${type}`}
    >
      {children}
    </span>
  );
}
