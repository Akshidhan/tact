import { Dexie } from "dexie";

export class TactDatabase extends Dexie {
  constructor() {
    super("tact");
    // Define versioned IndexedDB stores here when domain models are implemented.
  }
}

let dbInstance: TactDatabase | null = null;

export function getDb(): TactDatabase {
  if (typeof window === "undefined") {
    throw new Error("TactDatabase can only be accessed in the browser.");
  }

  if (!dbInstance) {
    dbInstance = new TactDatabase();
  }

  return dbInstance;
}
