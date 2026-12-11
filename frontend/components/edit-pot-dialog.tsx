'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Pot {
  id: string;
  slug: string;
  title: string;
  destinations: string[];
  startDate: string;
  endDate: string | null;
}

interface EditPotDialogProps {
  roomSlug: string;
  pot: Pot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditPotDialog({ roomSlug, pot, open, onOpenChange }: EditPotDialogProps) {
  const qc = useQueryClient();
  const [loading, setLoading] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [destinations, setDestinations] = React.useState<string[]>([]);
  const [startDate, setStartDate] = React.useState('');
  const [endDate, setEndDate] = React.useState('');

  React.useEffect(() => {
    if (pot && open) {
      setTitle(pot.title);
      setDestinations(pot.destinations);
      setStartDate(pot.startDate);
      setEndDate(pot.endDate ?? '');
    }
  }, [pot, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pot) return;
    
    setLoading(true);
    try {
      await api(`/rooms/${roomSlug}/pots/${pot.slug}`, {
        method: 'POST',
        body: {
          title: title.trim(),
          destinations: destinations.filter(d => d.trim()),
          startDate,
          endDate: endDate || null,
        },
      });
      
      await qc.invalidateQueries({ queryKey: ['room', roomSlug] });
      toast.success('Memory pot updated');
      onOpenChange(false);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function addDestination() {
    setDestinations([...destinations, '']);
  }

  function updateDestination(index: number, value: string) {
    const updated = [...destinations];
    updated[index] = value;
    setDestinations(updated);
  }

  function removeDestination(index: number) {
    setDestinations(destinations.filter((_, i) => i !== index));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader title="Edit memory pot" description="Update the details for this memory pot." />
        
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="edit-title">Title</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summer vacation"
              required
              minLength={2}
              maxLength={80}
            />
          </div>

          <div className="grid gap-2">
            <Label>Destinations</Label>
            {destinations.map((dest, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={dest}
                  onChange={(e) => updateDestination(i, e.target.value)}
                  placeholder="Enter a place"
                  required
                  maxLength={60}
                />
                {destinations.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeDestination(i)}>
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {destinations.length < 10 && (
              <Button type="button" variant="outline" size="sm" onClick={addDestination}>
                Add destination
              </Button>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-start-date">Start date</Label>
            <Input
              id="edit-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="edit-end-date">End date (optional)</Label>
            <Input
              id="edit-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={startDate}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Save changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
