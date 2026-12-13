// Offline POS queue. Sales are kept in IndexedDB while the browser is offline
// and sent again when the connection returns.
import Dexie, { type Table } from "dexie";

export type QueuedSale = {
  id?: number;
  createdAt: number;
  payload: string; // JSON: { items, payments, customerId, discount }
  attempts: number;
  lastError?: string;
};

class PosDatabase extends Dexie {
  sales!: Table<QueuedSale, number>;

  constructor() {
    super("reactify-pos");
    this.version(1).stores({ sales: "++id, createdAt" });
  }
}

let database: PosDatabase | null = null;

export function posDb(): PosDatabase {
  if (!database) database = new PosDatabase();
  return database;
}

export async function queueSale(payload: unknown): Promise<number> {
  return posDb().sales.add({
    createdAt: Date.now(),
    payload: JSON.stringify(payload),
    attempts: 0,
  });
}

export async function pendingSales(): Promise<QueuedSale[]> {
  return posDb().sales.orderBy("createdAt").toArray();
}

export async function pendingCount(): Promise<number> {
  return posDb().sales.count();
}

export async function removeSale(id: number) {
  await posDb().sales.delete(id);
}

export async function markFailed(id: number, error: string) {
  await posDb().sales.update(id, {
    attempts: (await posDb().sales.get(id))!.attempts + 1,
    lastError: error,
  });
}

/**
 * Send queued sales with the given sender.
 * A sale that the server rejects is kept and marked, so no data is lost.
 */
export async function flushQueue(
  send: (payload: string) => Promise<void>,
): Promise<{ sent: number; failed: number }> {
  const rows = await pendingSales();
  let sent = 0;
  let failed = 0;

  for (const row of rows) {
    if (!row.id) continue;
    try {
      await send(row.payload);
      await removeSale(row.id);
      sent += 1;
    } catch (error) {
      await markFailed(row.id, (error as Error).message);
      failed += 1;
    }
  }

  return { sent, failed };
}
