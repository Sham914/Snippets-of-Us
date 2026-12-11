'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface DeletePotDialogProps {
  roomSlug: string;
  potSlug: string;
  potTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeletePotDialog({ roomSlug, potSlug, potTitle, open, onOpenChange }: DeletePotDialogProps) {
  const qc = useQueryClient();
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  async function handleDelete() {
    setLoading(true);
    try {
      await api(`/rooms/${roomSlug}/pots/${potSlug}/delete`, { method: 'POST' });
      
      await qc.invalidateQueries({ queryKey: ['room', roomSlug] });
      toast.success('Memory pot deleted');
      onOpenChange(false);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader title="Delete memory pot?" />
        
        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="size-5 shrink-0 text-danger" aria-hidden />
            <div>
              <p className="text-sm">
                Are you sure you want to delete <strong>&quot;{potTitle}&quot;</strong>?
              </p>
            </div>
          </div>
          
          <div className="rounded-lg bg-danger/10 p-3 text-sm text-danger">
            <p className="font-medium">This action cannot be undone.</p>
            <p className="mt-1 text-danger/80">All photos, videos, and memories in this pot will be permanently deleted.</p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} loading={loading}>
            Delete permanently
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
