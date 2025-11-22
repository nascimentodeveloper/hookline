import { Variable, Environment, Collection } from "@/types";

export function resolveVariables(
  text: string,
  variables: Variable[]
): string {
  if (!text) return text;

  const enabledVars = variables.filter((v) => v.enabled);
  let resolved = text;

  enabledVars.forEach((variable) => {
    const regex = new RegExp(`\\{\\{${variable.key}\\}\\}`, "g");
    resolved = resolved.replace(regex, variable.value);
  });

  return resolved;
}

export function getAllVariables(
  activeEnvironment?: Environment,
  activeCollection?: Collection,
  allEnvironments: Environment[] = []
): Variable[] {
  const variables: Variable[] = [];

  const globalEnv = allEnvironments.find((e) => e.name === "Global");
  if (globalEnv) {
    variables.push(...globalEnv.variables);
  }

  if (activeEnvironment) {
    variables.push(...activeEnvironment.variables);
  }

  if (activeCollection) {
    variables.push(...activeCollection.variables);
  }

  return variables;
}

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

