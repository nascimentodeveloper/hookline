/**
 * Sistema de persistência usando IndexedDB
 * Armazena todos os dados do Hookline localmente no navegador
 */

import { AppState, HttpRequest, Collection, Environment, RequestHistory, UserSettings } from "@/types";

const DB_NAME = "hookline_db";
const DB_VERSION = 1;

// Stores do IndexedDB
const STORES = {
  REQUESTS: "requests",
  COLLECTIONS: "collections",
  ENVIRONMENTS: "environments",
  HISTORY: "history",
  SETTINGS: "settings",
} as const;

/**
 * Abre conexão com o IndexedDB
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Store de requests
      if (!db.objectStoreNames.contains(STORES.REQUESTS)) {
        const requestStore = db.createObjectStore(STORES.REQUESTS, { keyPath: "id" });
        requestStore.createIndex("collectionId", "collectionId", { unique: false });
      }

      // Store de coleções
      if (!db.objectStoreNames.contains(STORES.COLLECTIONS)) {
        const collectionStore = db.createObjectStore(STORES.COLLECTIONS, { keyPath: "id" });
        collectionStore.createIndex("parentId", "parentId", { unique: false });
      }

      // Store de ambientes
      if (!db.objectStoreNames.contains(STORES.ENVIRONMENTS)) {
        db.createObjectStore(STORES.ENVIRONMENTS, { keyPath: "id" });
      }

      // Store de histórico
      if (!db.objectStoreNames.contains(STORES.HISTORY)) {
        const historyStore = db.createObjectStore(STORES.HISTORY, { keyPath: "id" });
        historyStore.createIndex("requestId", "requestId", { unique: false });
        historyStore.createIndex("executedAt", "executedAt", { unique: false });
      }

      // Store de configurações
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: "id" });
      }
    };
  });
}

/**
 * Operações genéricas para qualquer store
 */
function getAll<T>(storeName: string): Promise<T[]> {
  return openDB().then((db) => {
    return new Promise<T[]>((resolve, reject) => {
      const transaction = db.transaction([storeName], "readonly");
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || []);
    });
  });
}

function get<T>(storeName: string, id: string): Promise<T | undefined> {
  return openDB().then((db) => {
    return new Promise<T | undefined>((resolve, reject) => {
      const transaction = db.transaction([storeName], "readonly");
      const store = transaction.objectStore(storeName);
      const request = store.get(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  });
}

function save<T extends { id: string }>(storeName: string, item: T): Promise<void> {
  return openDB().then((db) => {
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([storeName], "readwrite");
      const store = transaction.objectStore(storeName);
      const request = store.put(item);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  });
}

function saveAll<T extends { id: string }>(storeName: string, items: T[]): Promise<void> {
  return openDB().then((db) => {
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([storeName], "readwrite");
      const store = transaction.objectStore(storeName);
      let completed = 0;
      const total = items.length;

      if (total === 0) {
        resolve();
        return;
      }

      items.forEach((item) => {
        const request = store.put(item);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          completed++;
          if (completed === total) {
            resolve();
          }
        };
      });
    });
  });
}

function remove(storeName: string, id: string): Promise<void> {
  return openDB().then((db) => {
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([storeName], "readwrite");
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  });
}

function getByIndex<T>(storeName: string, indexName: string, value: string): Promise<T[]> {
  return openDB().then((db) => {
    return new Promise<T[]>((resolve, reject) => {
      const transaction = db.transaction([storeName], "readonly");
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || []);
    });
  });
}

// API específica para Requests
export const requestStorage = {
  getAll: () => getAll<HttpRequest>(STORES.REQUESTS),
  get: (id: string) => get<HttpRequest>(STORES.REQUESTS, id),
  save: (request: HttpRequest) => save(STORES.REQUESTS, request),
  saveAll: (requests: HttpRequest[]) => saveAll(STORES.REQUESTS, requests),
  remove: (id: string) => remove(STORES.REQUESTS, id),
  getByCollection: (collectionId: string) => getByIndex<HttpRequest>(STORES.REQUESTS, "collectionId", collectionId),
};

// API específica para Collections
export const collectionStorage = {
  getAll: () => getAll<Collection>(STORES.COLLECTIONS),
  get: (id: string) => get<Collection>(STORES.COLLECTIONS, id),
  save: (collection: Collection) => save(STORES.COLLECTIONS, collection),
  saveAll: (collections: Collection[]) => saveAll(STORES.COLLECTIONS, collections),
  remove: (id: string) => remove(STORES.COLLECTIONS, id),
  getByParent: (parentId: string) => getByIndex<Collection>(STORES.COLLECTIONS, "parentId", parentId),
};

// API específica para Environments
export const environmentStorage = {
  getAll: () => getAll<Environment>(STORES.ENVIRONMENTS),
  get: (id: string) => get<Environment>(STORES.ENVIRONMENTS, id),
  save: (environment: Environment) => save(STORES.ENVIRONMENTS, environment),
  saveAll: (environments: Environment[]) => saveAll(STORES.ENVIRONMENTS, environments),
  remove: (id: string) => remove(STORES.ENVIRONMENTS, id),
};

// API específica para History
export const historyStorage = {
  getAll: () => getAll<RequestHistory>(STORES.HISTORY),
  get: (id: string) => get<RequestHistory>(STORES.HISTORY, id),
  save: (history: RequestHistory) => save(STORES.HISTORY, history),
  saveAll: (history: RequestHistory[]) => saveAll(STORES.HISTORY, history),
  remove: (id: string) => remove(STORES.HISTORY, id),
  getByRequest: (requestId: string) => getByIndex<RequestHistory>(STORES.HISTORY, "requestId", requestId),
  getRecent: async (limit: number = 50): Promise<RequestHistory[]> => {
    const all = await getAll<RequestHistory>(STORES.HISTORY);
    return all.sort((a, b) => b.executedAt - a.executedAt).slice(0, limit);
  },
};

// API específica para Settings
export const settingsStorage = {
  get: async (): Promise<UserSettings | undefined> => {
    const result = await get<UserSettings & { id: string }>(STORES.SETTINGS, "default");
    return result;
  },
  save: (settings: UserSettings) => {
    return save(STORES.SETTINGS, { ...settings, id: "default" });
  },
};

/**
 * Exporta todos os dados para JSON
 */
export async function exportData(): Promise<AppState> {
  const [requests, collections, environments, history, settings] = await Promise.all([
    requestStorage.getAll(),
    collectionStorage.getAll(),
    environmentStorage.getAll(),
    historyStorage.getAll(),
    settingsStorage.get(),
  ]);

  return {
    requests,
    collections,
    environments,
    history,
    settings: settings || getDefaultSettings(),
    activeEnvironmentId: environments.find((e) => e.isActive)?.id,
  };
}

/**
 * Importa dados de JSON
 */
export async function importData(data: Partial<AppState>): Promise<void> {
  const promises: Promise<void>[] = [];

  if (data.requests) {
    promises.push(requestStorage.saveAll(data.requests));
  }

  if (data.collections) {
    promises.push(collectionStorage.saveAll(data.collections));
  }

  if (data.environments) {
    promises.push(environmentStorage.saveAll(data.environments));
  }

  if (data.history) {
    promises.push(historyStorage.saveAll(data.history));
  }

  if (data.settings) {
    promises.push(settingsStorage.save(data.settings));
  }

  await Promise.all(promises);
}

/**
 * Limpa todos os dados
 */
export async function clearAllData(): Promise<void> {
  const db = await openDB();
  const transaction = db.transaction(
    [STORES.REQUESTS, STORES.COLLECTIONS, STORES.ENVIRONMENTS, STORES.HISTORY, STORES.SETTINGS],
    "readwrite"
  );

  await Promise.all([
    new Promise<void>((resolve, reject) => {
      const request = transaction.objectStore(STORES.REQUESTS).clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    }),
    new Promise<void>((resolve, reject) => {
      const request = transaction.objectStore(STORES.COLLECTIONS).clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    }),
    new Promise<void>((resolve, reject) => {
      const request = transaction.objectStore(STORES.ENVIRONMENTS).clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    }),
    new Promise<void>((resolve, reject) => {
      const request = transaction.objectStore(STORES.HISTORY).clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    }),
    new Promise<void>((resolve, reject) => {
      const request = transaction.objectStore(STORES.SETTINGS).clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    }),
  ]);
}

/**
 * Retorna configurações padrão
 */
export function getDefaultSettings(): UserSettings {
  return {
    theme: "system",
    timeout: 30000,
    retries: 0,
    followRedirects: true,
    validateSSL: true,
  };
}

