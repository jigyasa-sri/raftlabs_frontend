import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center px-4">
      <div className="max-w-sm space-y-4 text-center">
        <div className="bg-muted text-muted-foreground mx-auto grid size-12 place-items-center rounded-full">
          <Compass className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold">This page does not exist</h1>
          <p className="text-muted-foreground text-sm">
            The link may be out of date, or the address may have a typo.
          </p>
        </div>
        <Button asChild>
          <Link to="/menu">Back to the menu</Link>
        </Button>
      </div>
    </div>
  );
}
