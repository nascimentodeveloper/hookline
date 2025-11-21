/**
 * Store global do Hookline usando Zustand
 * Gerencia todo o estado da aplicação e sincroniza com IndexedDB
 */

import { create } from "zustand";
import {
  HttpRequest,
  Collection,
  Environment,
  RequestHistory,
  UserSettings,
  Variable,
} from "@/types";
import {
  requestStorage,
  collectionStorage,
  environmentStorage,
  historyStorage,
  settingsStorage,
  getDefaultSettings,
} from "@/lib/storage";

interface AppStore {
  // Estado
  requests: HttpRequest[];
  collections: Collection[];
  environments: Environment[];
  activeEnvironmentId?: string;
  history: RequestHistory[];
  settings: UserSettings;
  activeRequestId?: string;
  activeCollectionId?: string;
  isLoading: boolean;

  // Actions - Requests
  addRequest: (request: Omit<HttpRequest, "id" | "createdAt" | "updatedAt">) => Promise<string>;
  updateRequest: (id: string, updates: Partial<HttpRequest>) => Promise<void>;
  deleteRequest: (id: string) => Promise<void>;
  duplicateRequest: (id: string) => Promise<void>;
  setActiveRequest: (id: string | undefined) => void;

  // Actions - Collections
  addCollection: (collection: Omit<Collection, "id" | "createdAt" | "updatedAt">) => Promise<string>;
  updateCollection: (id: string, updates: Partial<Collection>) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;
  addRequestToCollection: (requestId: string, collectionId: string) => Promise<void>;
  removeRequestFromCollection: (requestId: string, collectionId: string) => Promise<void>;
  setActiveCollection: (id: string | undefined) => void;

  // Actions - Environments
  addEnvironment: (environment: Omit<Environment, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateEnvironment: (id: string, updates: Partial<Environment>) => Promise<void>;
  deleteEnvironment: (id: string) => Promise<void>;
  setActiveEnvironment: (id: string | undefined) => Promise<void>;
  addVariable: (variable: Omit<Variable, "id">, scope: "global" | "environment" | "collection", scopeId?: string) => Promise<void>;
  updateVariable: (id: string, updates: Partial<Variable>) => Promise<void>;
  deleteVariable: (id: string) => Promise<void>;

  // Actions - History
  addHistory: (history: Omit<RequestHistory, "id">) => Promise<void>;
  clearHistory: () => Promise<void>;
  getHistoryByRequest: (requestId: string) => RequestHistory[];

  // Actions - Settings
  updateSettings: (updates: Partial<UserSettings>) => Promise<void>;

  // Actions - Load/Save
  loadData: () => Promise<void>;
  saveRequest: (request: HttpRequest) => Promise<void>;
  saveCollection: (collection: Collection) => Promise<void>;
}

// Gera ID único
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export const useAppStore = create<AppStore>()((set, get) => ({
      // Estado inicial
      requests: [],
      collections: [],
      environments: [],
      history: [],
      settings: getDefaultSettings(),
      isLoading: true,

      // Load data from IndexedDB
      loadData: async () => {
        set({ isLoading: true });
        try {
          const [requests, collections, environments, history, settings] = await Promise.all([
            requestStorage.getAll(),
            collectionStorage.getAll(),
            environmentStorage.getAll(),
            historyStorage.getAll(),
            settingsStorage.get(),
          ]);

          const activeEnv = environments.find((e) => e.isActive);

          set({
            requests,
            collections,
            environments,
            history,
            settings: settings || getDefaultSettings(),
            activeEnvironmentId: activeEnv?.id,
            isLoading: false,
          });
        } catch (error) {
          console.error("Error loading data:", error);
          set({ isLoading: false });
        }
      },

      // Requests
      addRequest: async (requestData) => {
        const now = Date.now();
        const request: HttpRequest = {
          ...requestData,
          id: generateId(),
          createdAt: now,
          updatedAt: now,
        };

        await requestStorage.save(request);
        set((state) => ({
          requests: [...state.requests, request],
          activeRequestId: request.id,
        }));

        return request.id;
      },

      updateRequest: async (id, updates) => {
        const state = get();
        const request = state.requests.find((r) => r.id === id);
        if (!request) return;

        const updated: HttpRequest = {
          ...request,
          ...updates,
          updatedAt: Date.now(),
        };

        await requestStorage.save(updated);
        set((state) => ({
          requests: state.requests.map((r) => (r.id === id ? updated : r)),
        }));
      },

      deleteRequest: async (id) => {
        await requestStorage.remove(id);
        set((state) => ({
          requests: state.requests.filter((r) => r.id !== id),
          activeRequestId: state.activeRequestId === id ? undefined : state.activeRequestId,
        }));
      },

      duplicateRequest: async (id) => {
        const state = get();
        const request = state.requests.find((r) => r.id === id);
        if (!request) return;

        const duplicated: HttpRequest = {
          ...request,
          id: generateId(),
          name: `${request.name} (Copy)`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        await requestStorage.save(duplicated);
        set((state) => ({
          requests: [...state.requests, duplicated],
          activeRequestId: duplicated.id,
        }));
      },

      setActiveRequest: (id) => {
        set({ activeRequestId: id });
      },

      saveRequest: async (request) => {
        await requestStorage.save(request);
        set((state) => ({
          requests: state.requests.map((r) => (r.id === request.id ? request : r)),
        }));
      },

      // Collections
      addCollection: async (collectionData) => {
        const now = Date.now();
        const collection: Collection = {
          ...collectionData,
          id: generateId(),
          createdAt: now,
          updatedAt: now,
        };

        await collectionStorage.save(collection);
        set((state) => ({
          collections: [...state.collections, collection],
        }));

        return collection.id;
      },

      updateCollection: async (id, updates) => {
        const state = get();
        const collection = state.collections.find((c) => c.id === id);
        if (!collection) return;

        const updated: Collection = {
          ...collection,
          ...updates,
          updatedAt: Date.now(),
        };

        await collectionStorage.save(updated);
        set((state) => ({
          collections: state.collections.map((c) => (c.id === id ? updated : c)),
        }));
      },

      deleteCollection: async (id) => {
        await collectionStorage.remove(id);
        set((state) => ({
          collections: state.collections.filter((c) => c.id !== id),
          activeCollectionId: state.activeCollectionId === id ? undefined : state.activeCollectionId,
        }));
      },

      addRequestToCollection: async (requestId, collectionId) => {
        const state = get();
        const collection = state.collections.find((c) => c.id === collectionId);
        if (!collection) return;

        if (!collection.requestIds.includes(requestId)) {
          const updated: Collection = {
            ...collection,
            requestIds: [...collection.requestIds, requestId],
            updatedAt: Date.now(),
          };

          await collectionStorage.save(updated);
          set((state) => ({
            collections: state.collections.map((c) => (c.id === collectionId ? updated : c)),
          }));
        }
      },

      removeRequestFromCollection: async (requestId, collectionId) => {
        const state = get();
        const collection = state.collections.find((c) => c.id === collectionId);
        if (!collection) return;

        const updated: Collection = {
          ...collection,
          requestIds: collection.requestIds.filter((id) => id !== requestId),
          updatedAt: Date.now(),
        };

        await collectionStorage.save(updated);
        set((state) => ({
          collections: state.collections.map((c) => (c.id === collectionId ? updated : c)),
        }));
      },

      setActiveCollection: (id) => {
        set({ activeCollectionId: id });
      },

      saveCollection: async (collection) => {
        await collectionStorage.save(collection);
        set((state) => ({
          collections: state.collections.map((c) => (c.id === collection.id ? collection : c)),
        }));
      },

      // Environments
      addEnvironment: async (environmentData) => {
        const now = Date.now();
        const environment: Environment = {
          ...environmentData,
          id: generateId(),
          createdAt: now,
          updatedAt: now,
        };

        await environmentStorage.save(environment);
        set((state) => ({
          environments: [...state.environments, environment],
        }));
      },

      updateEnvironment: async (id, updates) => {
        const state = get();
        const environment = state.environments.find((e) => e.id === id);
        if (!environment) return;

        const updated: Environment = {
          ...environment,
          ...updates,
          updatedAt: Date.now(),
        };

        await environmentStorage.save(updated);
        set((state) => ({
          environments: state.environments.map((e) => (e.id === id ? updated : e)),
        }));
      },

      deleteEnvironment: async (id) => {
        await environmentStorage.remove(id);
        set((state) => ({
          environments: state.environments.filter((e) => e.id !== id),
          activeEnvironmentId: state.activeEnvironmentId === id ? undefined : state.activeEnvironmentId,
        }));
      },

      setActiveEnvironment: async (id) => {
        const state = get();
        // Desativa todos os ambientes
        const updatedEnvironments = state.environments.map((e) => ({
          ...e,
          isActive: e.id === id,
        }));

        await Promise.all(updatedEnvironments.map((e) => environmentStorage.save(e)));

        set({
          environments: updatedEnvironments,
          activeEnvironmentId: id,
        });
      },

      // Variables
      addVariable: async (variableData, scope, scopeId) => {
        const variable: Variable = {
          ...variableData,
          id: generateId(),
          scope,
          environmentId: scope === "environment" ? scopeId : undefined,
          collectionId: scope === "collection" ? scopeId : undefined,
        };

        const state = get();

        if (scope === "global") {
          // Variáveis globais são armazenadas em um ambiente especial ou nas settings
          // Por enquanto, vamos criar um ambiente "Global" se não existir
          let globalEnv = state.environments.find((e) => e.name === "Global");
          if (!globalEnv) {
            const now = Date.now();
            globalEnv = {
              id: generateId(),
              name: "Global",
              variables: [],
              isActive: false,
              createdAt: now,
              updatedAt: now,
            };
            await environmentStorage.save(globalEnv);
            set((state) => ({
              environments: [...state.environments, globalEnv!],
            }));
          }

          const updated: Environment = {
            ...globalEnv,
            variables: [...globalEnv.variables, variable],
            updatedAt: Date.now(),
          };

          await environmentStorage.save(updated);
          set((state) => ({
            environments: state.environments.map((e) => (e.id === updated.id ? updated : e)),
          }));
        } else if (scope === "environment" && scopeId) {
          const environment = state.environments.find((e) => e.id === scopeId);
          if (environment) {
            const updated: Environment = {
              ...environment,
              variables: [...environment.variables, variable],
              updatedAt: Date.now(),
            };
            await environmentStorage.save(updated);
            set((state) => ({
              environments: state.environments.map((e) => (e.id === scopeId ? updated : e)),
            }));
          }
        } else if (scope === "collection" && scopeId) {
          const collection = state.collections.find((c) => c.id === scopeId);
          if (collection) {
            const updated: Collection = {
              ...collection,
              variables: [...collection.variables, variable],
              updatedAt: Date.now(),
            };
            await collectionStorage.save(updated);
            set((state) => ({
              collections: state.collections.map((c) => (c.id === scopeId ? updated : c)),
            }));
          }
        }
      },

      updateVariable: async (id, updates) => {
        const state = get();

        // Buscar variável em environments
        for (const env of state.environments) {
          const variable = env.variables.find((v) => v.id === id);
          if (variable) {
            const updated: Environment = {
              ...env,
              variables: env.variables.map((v) => (v.id === id ? { ...v, ...updates } : v)),
              updatedAt: Date.now(),
            };
            await environmentStorage.save(updated);
            set((state) => ({
              environments: state.environments.map((e) => (e.id === env.id ? updated : e)),
            }));
            return;
          }
        }

        // Buscar variável em collections
        for (const collection of state.collections) {
          const variable = collection.variables.find((v) => v.id === id);
          if (variable) {
            const updated: Collection = {
              ...collection,
              variables: collection.variables.map((v) => (v.id === id ? { ...v, ...updates } : v)),
              updatedAt: Date.now(),
            };
            await collectionStorage.save(updated);
            set((state) => ({
              collections: state.collections.map((c) => (c.id === collection.id ? updated : c)),
            }));
            return;
          }
        }
      },

      deleteVariable: async (id) => {
        const state = get();

        // Buscar e remover de environments
        for (const env of state.environments) {
          const variable = env.variables.find((v) => v.id === id);
          if (variable) {
            const updated: Environment = {
              ...env,
              variables: env.variables.filter((v) => v.id !== id),
              updatedAt: Date.now(),
            };
            await environmentStorage.save(updated);
            set((state) => ({
              environments: state.environments.map((e) => (e.id === env.id ? updated : e)),
            }));
            return;
          }
        }

        // Buscar e remover de collections
        for (const collection of state.collections) {
          const variable = collection.variables.find((v) => v.id === id);
          if (variable) {
            const updated: Collection = {
              ...collection,
              variables: collection.variables.filter((v) => v.id !== id),
              updatedAt: Date.now(),
            };
            await collectionStorage.save(updated);
            set((state) => ({
              collections: state.collections.map((c) => (c.id === collection.id ? updated : c)),
            }));
            return;
          }
        }
      },

      // History
      addHistory: async (historyData) => {
        const history: RequestHistory = {
          ...historyData,
          id: generateId(),
        };

        await historyStorage.save(history);
        set((state) => ({
          history: [history, ...state.history].slice(0, 1000), // Limitar a 1000 entradas
        }));
      },

      clearHistory: async () => {
        const state = get();
        const allIds = state.history.map((h) => h.id);
        await Promise.all(allIds.map((id) => historyStorage.remove(id)));
        set({ history: [] });
      },

      getHistoryByRequest: (requestId) => {
        const state = get();
        return state.history.filter((h) => h.requestId === requestId);
      },

      // Settings
      updateSettings: async (updates) => {
        const state = get();
        const updated: UserSettings = {
          ...state.settings,
          ...updates,
        };

        await settingsStorage.save(updated);
        set({ settings: updated });
      },
    })
);

