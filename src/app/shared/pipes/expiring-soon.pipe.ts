import { Pipe, PipeTransform } from '@angular/core';

export type Urgency = 'urgent' | 'soon' | 'ok';

export const URGENT_THRESHOLD_DAYS = 1;
export const SOON_THRESHOLD_DAYS = 3;

@Pipe({ name: 'expiringSoon' })
export class ExpiringSoonPipe implements PipeTransform {
  transform(expiresAt: string | Date | null | undefined, today: Date = new Date()): Urgency {
    if (!expiresAt) return 'ok';
    const expiry = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt;
    if (Number.isNaN(expiry.getTime())) return 'ok';
    const days = daysBetween(today, expiry);
    if (days <= URGENT_THRESHOLD_DAYS) return 'urgent';
    if (days <= SOON_THRESHOLD_DAYS) return 'soon';
    return 'ok';
  }
}

function daysBetween(from: Date, to: Date): number {
  const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const toMidnight = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const diff = toMidnight.getTime() - fromMidnight.getTime();
  return Math.floor(diff / 86_400_000);
}
