/**
 * Executor de requests HTTP
 * Executa requests com suporte a variáveis, scripts e diferentes tipos de body
 */

import { HttpRequest, HttpResponse, AuthConfig, UserSettings } from "@/types";
import { resolveVariables, getAllVariables } from "./variableResolver";
import { Environment, Collection } from "@/types";

/**
 * Executa um script JavaScript em um contexto isolado
 */
function executeScript(code: string, context: Record<string, any>): any {
  if (!code || !code.trim()) return;

  try {
    // Cria um contexto isolado para o script
    const scriptContext = {
      ...context,
      console: {
        log: (...args: any[]) => console.log("[Pre/Post Script]", ...args),
        error: (...args: any[]) => console.error("[Pre/Post Script]", ...args),
        warn: (...args: any[]) => console.warn("[Pre/Post Script]", ...args),
      },
    };

    // Cria função com o código do script
    const func = new Function(
      ...Object.keys(scriptContext),
      `
      try {
        ${code}
      } catch (error) {
        console.error("Script error:", error);
        throw error;
      }
    `
    );

    return func(...Object.values(scriptContext));
  } catch (error) {
    console.error("Error executing script:", error);
    throw error;
  }
}

/**
 * Aplica autenticação ao request
 */
function applyAuth(
  request: RequestInit,
  auth: AuthConfig,
  variables: any[]
): RequestInit {
  if (auth.type === "none") return request;

  const headers = new Headers(request.headers);

  if (auth.type === "basic" && auth.basic) {
    const username = resolveVariables(auth.basic.username, variables);
    const password = resolveVariables(auth.basic.password, variables);
    const credentials = btoa(`${username}:${password}`);
    headers.set("Authorization", `Basic ${credentials}`);
  } else if (auth.type === "bearer" && auth.bearer) {
    const token = resolveVariables(auth.bearer.token, variables);
    headers.set("Authorization", `Bearer ${token}`);
  } else if (auth.type === "api-key" && auth.apiKey) {
    const key = resolveVariables(auth.apiKey.key, variables);
    const value = resolveVariables(auth.apiKey.value, variables);
    if (auth.apiKey.location === "header") {
      headers.set(key, value);
    }
    // Query params serão adicionados na URL
  } else if (auth.type === "oauth2" && auth.oauth2) {
    // OAuth2 requer token de acesso
    if (auth.oauth2.accessToken) {
      const token = resolveVariables(auth.oauth2.accessToken, variables);
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  return {
    ...request,
    headers,
  };
}

/**
 * Prepara o body da requisição
 */
function prepareBody(
  bodyType: string,
  body: string,
  formData: any[],
  variables: any[]
): { body?: BodyInit; headers?: HeadersInit } {
  const resolvedBody = resolveVariables(body, variables);
  const headers: HeadersInit = {};

  if (bodyType === "none" || !resolvedBody) {
    return {};
  }

  if (bodyType === "json") {
    try {
      // Tenta fazer parse do JSON para validar
      JSON.parse(resolvedBody);
      headers["Content-Type"] = "application/json";
      return { body: resolvedBody, headers };
    } catch {
      // Se não for JSON válido, retorna como texto
      headers["Content-Type"] = "application/json";
      return { body: resolvedBody, headers };
    }
  }

  if (bodyType === "x-www-form-urlencoded") {
    const formDataObj = new URLSearchParams();
    formData
      .filter((item) => item.enabled)
      .forEach((item) => {
        const key = resolveVariables(item.key, variables);
        const value = resolveVariables(item.value, variables);
        formDataObj.append(key, value);
      });
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    return { body: formDataObj.toString(), headers };
  }

  if (bodyType === "form-data") {
    const formDataObj = new FormData();
    formData
      .filter((item) => item.enabled)
      .forEach((item) => {
        const key = resolveVariables(item.key, variables);
        if (item.type === "file") {
          // File uploads precisariam de um File object
          // Por enquanto, tratamos como texto
          formDataObj.append(key, resolveVariables(item.value, variables));
        } else {
          formDataObj.append(key, resolveVariables(item.value, variables));
        }
      });
    // Não definir Content-Type para FormData, o browser faz isso automaticamente
    return { body: formDataObj };
  }

  // Raw body
  return { body: resolvedBody };
}

/**
 * Executa um request HTTP
 */
export async function executeRequest(
  request: HttpRequest,
  settings: UserSettings,
  activeEnvironment?: Environment,
  activeCollection?: Collection,
  allEnvironments: Environment[] = []
): Promise<HttpResponse> {
  const startTime = performance.now();

  // Obtém todas as variáveis disponíveis
  const variables = getAllVariables(activeEnvironment, activeCollection, allEnvironments);

  // Contexto para scripts
  const scriptContext: Record<string, any> = {
    request: {
      method: request.method,
      url: request.url,
      headers: request.headers,
      body: request.body,
    },
    environment: activeEnvironment,
    variables: variables.reduce((acc, v) => {
      acc[v.key] = v.value;
      return acc;
    }, {} as Record<string, string>),
  };

  // Executa script pré-request
  if (request.preRequestScript.enabled && request.preRequestScript.code) {
    try {
      executeScript(request.preRequestScript.code, scriptContext);
      // Script pode modificar o request através do contexto
      if (scriptContext.request) {
        Object.assign(request, scriptContext.request);
      }
    } catch (error) {
      console.error("Pre-request script error:", error);
    }
  }

  // Resolve variáveis na URL
  let url = resolveVariables(request.url, variables);

  // Adiciona query params
  const queryParams = request.queryParams
    .filter((p) => p.enabled && p.key)
    .map((p) => {
      const key = resolveVariables(p.key, variables);
      const value = resolveVariables(p.value, variables);
      return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
    });

  // Adiciona API Key como query param se necessário
  if (request.auth.type === "api-key" && request.auth.apiKey?.location === "query") {
    const key = resolveVariables(request.auth.apiKey.key, variables);
    const value = resolveVariables(request.auth.apiKey.value, variables);
    queryParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  }

  if (queryParams.length > 0) {
    const separator = url.includes("?") ? "&" : "?";
    url = `${url}${separator}${queryParams.join("&")}`;
  }

  // Prepara headers
  const headers = new Headers();
  request.headers
    .filter((h) => h.enabled && h.key)
    .forEach((h) => {
      const key = resolveVariables(h.key, variables);
      const value = resolveVariables(h.value, variables);
      headers.set(key, value);
    });

  // Prepara body
  const { body: requestBody, headers: bodyHeaders } = prepareBody(
    request.bodyType,
    request.body,
    request.formData,
    variables
  );

  // Mescla headers do body
  if (bodyHeaders) {
    Object.entries(bodyHeaders).forEach(([key, value]) => {
      headers.set(key, value as string);
    });
  }

  // Prepara configuração do fetch
  const fetchOptions: RequestInit = {
    method: request.method,
    headers,
    body: requestBody,
    redirect: settings.followRedirects ? "follow" : "manual",
  };

  // Aplica autenticação
  const finalOptions = applyAuth(fetchOptions, request.auth, variables);

  // Configura timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), settings.timeout);
  finalOptions.signal = controller.signal;

  try {
    // Executa o request
    const response = await fetch(url, finalOptions);
    clearTimeout(timeoutId);

    // Lê o body da resposta
    const responseText = await response.text();
    const endTime = performance.now();
    const time = Math.round(endTime - startTime);

    // Converte headers para objeto
    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    const httpResponse: HttpResponse = {
      id: `${Date.now()}-${Math.random()}`,
      requestId: request.id,
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      body: responseText,
      time,
      size: new Blob([responseText]).size,
      timestamp: Date.now(),
    };

    // Executa script pós-request
    if (request.postRequestScript.enabled && request.postRequestScript.code) {
      try {
        const postContext = {
          ...scriptContext,
          response: {
            status: httpResponse.status,
            statusText: httpResponse.statusText,
            headers: httpResponse.headers,
            body: httpResponse.body,
            time: httpResponse.time,
          },
        };
        executeScript(request.postRequestScript.code, postContext);
      } catch (error) {
        console.error("Post-request script error:", error);
      }
    }

    return httpResponse;
  } catch (error: any) {
    clearTimeout(timeoutId);
    const endTime = performance.now();
    const time = Math.round(endTime - startTime);

    return {
      id: `${Date.now()}-${Math.random()}`,
      requestId: request.id,
      status: 0,
      statusText: "Error",
      headers: {},
      body: JSON.stringify({
        error: error.message || "Request failed",
        type: error.name || "Error",
      }),
      time,
      size: 0,
      timestamp: Date.now(),
    };
  }
}

