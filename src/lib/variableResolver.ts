/**
 * Sistema de resolução de variáveis
 * Substitui variáveis {{variable}} por valores reais
 */

import { Variable, Environment, Collection } from "@/types";

/**
 * Resolve variáveis em uma string
 * Suporta sintaxe {{variable}} ou {{variable.key}}
 */
export function resolveVariables(
  text: string,
  variables: Variable[]
): string {
  if (!text) return text;

  // Filtra apenas variáveis habilitadas
  const enabledVars = variables.filter((v) => v.enabled);

  let resolved = text;

  // Substitui variáveis no formato {{variable}}
  enabledVars.forEach((variable) => {
    const regex = new RegExp(`\\{\\{${variable.key}\\}\\}`, "g");
    resolved = resolved.replace(regex, variable.value);
  });

  return resolved;
}

/**
 * Obtém todas as variáveis disponíveis considerando escopo
 */
export function getAllVariables(
  activeEnvironment?: Environment,
  activeCollection?: Collection,
  allEnvironments: Environment[] = []
): Variable[] {
  const variables: Variable[] = [];

  // Variáveis globais (do ambiente "Global" se existir)
  const globalEnv = allEnvironments.find((e) => e.name === "Global");
  if (globalEnv) {
    variables.push(...globalEnv.variables);
  }

  // Variáveis do ambiente ativo
  if (activeEnvironment) {
    variables.push(...activeEnvironment.variables);
  }

  // Variáveis da coleção ativa
  if (activeCollection) {
    variables.push(...activeCollection.variables);
  }

  return variables;
}

/**
 * Resolve variáveis em um objeto (recursivo)
 */
export function resolveVariablesInObject<T extends Record<string, any>>(
  obj: T,
  variables: Variable[]
): T {
  if (typeof obj !== "object" || obj === null) {
    return typeof obj === "string" ? (resolveVariables(obj, variables) as T) : obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => resolveVariablesInObject(item, variables)) as T;
  }

  const resolved: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") {
      resolved[key] = resolveVariables(value, variables);
    } else if (typeof value === "object" && value !== null) {
      resolved[key] = resolveVariablesInObject(value, variables);
    } else {
      resolved[key] = value;
    }
  }

  return resolved as T;
}

