import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/states';

export default function NotFound() {
  return (
    <div className="pt-12">
      <EmptyState title="We can't find that page" body="The link may be mistyped or the page may have moved." action={<Button asChild><Link href="/">Go home</Link></Button>} />
    </div>
  );
}
