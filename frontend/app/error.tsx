'use client';

import { ErrorState } from '@/components/states';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="pt-12">
      <ErrorState title="Something broke on our side" message="Nothing you did caused this. Try again, and if it keeps happening, come back in a few minutes." onRetry={reset} />
    </div>
  );
}
