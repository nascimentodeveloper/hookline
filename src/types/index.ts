/**
 * Tipos principais do Hookline
 * Define todas as estruturas de dados usadas no aplicativo
 */

// Métodos HTTP suportados
export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "HEAD" | "OPTIONS";

// Tipos de corpo de requisição
export type BodyType = "json" | "form-data" | "x-www-form-urlencoded" | "raw" | "none";

// Tipos de autenticação
export type AuthType = "none" | "basic" | "bearer" | "oauth2" | "api-key";

// Configuração de autenticação
export interface AuthConfig {
  type: AuthType;
  basic?: {
    username: string;
    password: string;
  };
  bearer?: {
    token: string;
  };
  oauth2?: {
    tokenUrl: string;
    clientId: string;
    clientSecret: string;
    scope: string;
    grantType: "authorization_code" | "client_credentials" | "password";
    accessToken?: string;
    refreshToken?: string;
    expiresIn?: number;
    tokenType?: string;
  };
  apiKey?: {
    key: string;
    value: string;
    location: "header" | "query";
  };
}

// Header HTTP
export interface Header {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

// Parâmetro de query
export interface QueryParam {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

// Item de FormData
export interface FormDataItem {
  id: string;
  key: string;
  value: string;
  type: "text" | "file";
  enabled: boolean;
}

// Script pré ou pós-request
export interface RequestScript {
  enabled: boolean;
  code: string;
}

// Request HTTP completo
export interface HttpRequest {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers: Header[];
  queryParams: QueryParam[];
  bodyType: BodyType;
  body: string; // JSON string, form data string, etc
  formData: FormDataItem[];
  auth: AuthConfig;
  preRequestScript: RequestScript;
  postRequestScript: RequestScript;
  description?: string;
  collectionId?: string;
  createdAt: number;
  updatedAt: number;
}

// Resposta HTTP
export interface HttpResponse {
  id: string;
  requestId: string;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  time: number;
  size: number;
  timestamp: number;
}

// Histórico de execução
export interface RequestHistory {
  id: string;
  requestId: string;
  response: HttpResponse;
  executedAt: number;
}

// Variável de ambiente ou coleção
export interface Variable {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
  scope: "global" | "environment" | "collection";
  environmentId?: string;
  collectionId?: string;
}

// Ambiente (conjunto de variáveis)
export interface Environment {
  id: string;
  name: string;
  variables: Variable[];
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

// Coleção de requests
export interface Collection {
  id: string;
  name: string;
  description?: string;
  parentId?: string; // Para subcoleções
  requestIds: string[];
  collectionIds: string[]; // IDs de subcoleções
  variables: Variable[];
  createdAt: number;
  updatedAt: number;
}

// Configurações do usuário
export interface UserSettings {
  theme: "light" | "dark" | "system";
  timeout: number; // em milissegundos
  retries: number;
  proxy?: {
    enabled: boolean;
    host: string;
    port: number;
    username?: string;
    password?: string;
  };
  followRedirects: boolean;
  validateSSL: boolean;
}

// Estado completo da aplicação
export interface AppState {
  requests: HttpRequest[];
  collections: Collection[];
  environments: Environment[];
  activeEnvironmentId?: string;
  history: RequestHistory[];
  settings: UserSettings;
  activeRequestId?: string;
  activeCollectionId?: string;
}

