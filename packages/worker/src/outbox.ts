export interface Message {
  to: string;
  subject: string;
  body: string;
}

export type Sender = (message: Message) => Promise<void>;

export const MAX_ATTEMPTS = 3;

interface Entry {
  message: Message;
  attempts: number;
}

export class Outbox {
  private queue: Entry[] = [];
  readonly failed: Message[] = [];

  get pending(): number {
    return this.queue.length;
  }

  add(message: Message): void {
    this.queue.push({ message, attempts: 0 });
  }

  /** Tries every waiting message once. A message that fails three times is set aside. */
  async flush(send: Sender): Promise<number> {
    const batch = this.queue;
    this.queue = [];
    let delivered = 0;
    for (const entry of batch) {
      try {
        await send(entry.message);
        delivered += 1;
      } catch {
        entry.attempts += 1;
        if (entry.attempts >= MAX_ATTEMPTS) this.failed.push(entry.message);
        else this.queue.push(entry);
      }
    }
    return delivered;
  }
}
