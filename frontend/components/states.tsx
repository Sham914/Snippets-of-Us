import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Dashed outline = "this is where something will go". Used for every empty state. */
export function EmptyState({ icon, title, body, action, className }: {
  icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-muted/50 px-6 py-14 text-center', className)}>
      {icon ? <div className="text-muted">{icon}</div> : null}
      <h2 className="text-base font-semibold">{title}</h2>
      {body ? <p className="max-w-sm text-sm text-muted">{body}</p> : null}
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title = "That didn't load", message, onRetry, action }: {
  title?: string; message: string; onRetry?: () => void; action?: React.ReactNode;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-danger/40 px-6 py-14 text-center">
      <AlertTriangle className="size-6 text-danger" aria-hidden />
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-muted">{message}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {onRetry ? <Button variant="outline" onClick={onRetry}>Try again</Button> : null}
        {action}
      </div>
    </div>
  );
}
