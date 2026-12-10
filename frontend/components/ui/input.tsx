import * as React from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-lg border border-line bg-paper px-3 text-base text-text placeholder:text-muted/70 sm:text-sm',
        'transition-colors hover:border-muted/50 focus-visible:border-dusk focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusk/25',
        'aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/20 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}
