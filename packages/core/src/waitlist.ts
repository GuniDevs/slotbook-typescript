export interface WaitEntry {
  customerId: string;
  providerId: string;
  day: string;
  joinedAt: Date;
  priority: boolean;
}

export class Waitlist {
  private entries: WaitEntry[] = [];

  join(entry: WaitEntry): number {
    const same = (e: WaitEntry) =>
      e.customerId === entry.customerId && e.providerId === entry.providerId && e.day === entry.day;
    if (!this.entries.some(same)) this.entries.push(entry);
    return this.queue(entry.providerId, entry.day).findIndex(same) + 1;
  }

  /** Takes the next customer: priority first, then whoever has waited longest. */
  next(providerId: string, day: string): WaitEntry | undefined {
    const first = this.queue(providerId, day)[0];
    this.entries = this.entries.filter((e) => e !== first);
    return first;
  }

  private queue(providerId: string, day: string): WaitEntry[] {
    return this.entries
      .filter((e) => e.providerId === providerId && e.day === day)
      .sort((a, b) => Number(b.priority) - Number(a.priority) || a.joinedAt.getTime() - b.joinedAt.getTime());
  }
}
