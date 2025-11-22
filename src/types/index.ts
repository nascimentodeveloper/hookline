export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "HEAD" | "OPTIONS";

export type BodyType = "json" | "form-data" | "x-www-form-urlencoded" | "raw" | "none";

export type AuthType = "none" | "basic" | "bearer" | "oauth2" | "api-key";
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

export interface Header {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface QueryParam {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface FormDataItem {
  id: string;
  key: string;
  value: string;
  type: "text" | "file";
  enabled: boolean;
}

export interface RequestScript {
  enabled: boolean;
  code: string;
}

export interface HttpRequest {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  headers: Header[];
  queryParams: QueryParam[];
  bodyType: BodyType;
  body: string;
  formData: FormDataItem[];
  auth: AuthConfig;
  preRequestScript: RequestScript;
  postRequestScript: RequestScript;
  description?: string;
  collectionId?: string;
  createdAt: number;
  updatedAt: number;
}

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

export interface RequestHistory {
  id: string;
  requestId: string;
  response: HttpResponse;
  executedAt: number;
}

export interface Variable {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
  scope: "global" | "environment" | "collection";
  environmentId?: string;
  collectionId?: string;
}

export interface Environment {
  id: string;
  name: string;
  variables: Variable[];
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  requestIds: string[];
  collectionIds: string[];
  variables: Variable[];
  createdAt: number;
  updatedAt: number;
}

export interface UserSettings {
  theme: "light" | "dark" | "system";
  timeout: number;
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

