/**
 * Gerenciador de Ambientes
 * Permite criar, editar e gerenciar variáveis de ambiente
 */

import { useState } from "react";
import { Globe, Plus, Trash2, Edit, Check, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore } from "@/store/useAppStore";
import { Environment, Variable } from "@/types";
import { toast } from "sonner";

export const EnvironmentManager = () => {
  const {
    environments,
    activeEnvironmentId,
    setActiveEnvironment,
    addEnvironment,
    updateEnvironment,
    deleteEnvironment,
  } = useAppStore();
  const [open, setOpen] = useState(false);
  const [editingEnv, setEditingEnv] = useState<Environment | null>(null);
  const [newVarKey, setNewVarKey] = useState("");
  const [newVarValue, setNewVarValue] = useState("");

  const activeEnvironment = environments.find((e) => e.id === activeEnvironmentId);

  const handleCreateEnvironment = async () => {
    const name = prompt("Environment name:");
    if (!name) return;

    await addEnvironment({
      name,
      variables: [],
      isActive: false,
    });
    toast.success("Environment created");
  };

  const handleDeleteEnvironment = async (id: string) => {
    if (confirm("Are you sure you want to delete this environment?")) {
      await deleteEnvironment(id);
      toast.success("Environment deleted");
    }
  };

  const handleAddVariable = async (envId: string) => {
    if (!newVarKey.trim()) {
      toast.error("Variable key is required");
      return;
    }

    const env = environments.find((e) => e.id === envId);
    if (!env) return;

    const newVar: Variable = {
      id: `${Date.now()}`,
      key: newVarKey,
      value: newVarValue,
      enabled: true,
      scope: "environment",
      environmentId: envId,
    };

    await updateEnvironment(envId, {
      variables: [...env.variables, newVar],
    });

    setNewVarKey("");
    setNewVarValue("");
    toast.success("Variable added");
  };

  const handleUpdateVariable = async (envId: string, varId: string, updates: Partial<Variable>) => {
    const env = environments.find((e) => e.id === envId);
    if (!env) return;

    await updateEnvironment(envId, {
      variables: env.variables.map((v) => (v.id === varId ? { ...v, ...updates } : v)),
    });
  };

  const handleDeleteVariable = async (envId: string, varId: string) => {
    const env = environments.find((e) => e.id === envId);
    if (!env) return;

    await updateEnvironment(envId, {
      variables: env.variables.filter((v) => v.id !== varId),
    });
    toast.success("Variable deleted");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Globe className="h-4 w-4" />
          {activeEnvironment ? activeEnvironment.name : "No Environment"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Environments</DialogTitle>
          <DialogDescription>
            Manage environments and variables for your requests
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold">Environments</h3>
            <Button onClick={handleCreateEnvironment} size="sm" variant="outline" className="gap-2">
              <Plus className="h-3 w-3" />
              New Environment
            </Button>
          </div>

          <ScrollArea className="h-[400px]">
            <div className="space-y-2">
              {environments.map((env) => (
                <div
                  key={env.id}
                  className={`p-3 border rounded-md ${
                    env.id === activeEnvironmentId ? "border-primary bg-primary/5" : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={env.id === activeEnvironmentId}
                        onChange={() => setActiveEnvironment(env.id)}
                        className="cursor-pointer"
                      />
                      <span className="font-medium">{env.name}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingEnv(editingEnv?.id === env.id ? null : env)}
                      >
                        {editingEnv?.id === env.id ? <X className="h-3 w-3" /> : <Edit className="h-3 w-3" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteEnvironment(env.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {editingEnv?.id === env.id && (
                    <div className="space-y-2 mt-3 pt-3 border-t">
                      <div className="text-sm font-medium mb-2">Variables</div>
                      {env.variables.map((variable) => (
                        <div key={variable.id} className="flex gap-2 items-center">
                          <Switch
                            checked={variable.enabled}
                            onCheckedChange={(checked) =>
                              handleUpdateVariable(env.id, variable.id, { enabled: checked })
                            }
                          />
                          <Input
                            value={variable.key}
                            onChange={(e) =>
                              handleUpdateVariable(env.id, variable.id, { key: e.target.value })
                            }
                            placeholder="Key"
                            className="flex-1 text-sm"
                          />
                          <Input
                            value={variable.value}
                            onChange={(e) =>
                              handleUpdateVariable(env.id, variable.id, { value: e.target.value })
                            }
                            placeholder="Value"
                            className="flex-1 text-sm"
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteVariable(env.id, variable.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                      <div className="flex gap-2 mt-2">
                        <Input
                          value={newVarKey}
                          onChange={(e) => setNewVarKey(e.target.value)}
                          placeholder="Variable key"
                          className="flex-1 text-sm"
                        />
                        <Input
                          value={newVarValue}
                          onChange={(e) => setNewVarValue(e.target.value)}
                          placeholder="Variable value"
                          className="flex-1 text-sm"
                        />
                        <Button
                          size="sm"
                          onClick={() => handleAddVariable(env.id)}
                          className="gap-2"
                        >
                          <Plus className="h-3 w-3" />
                          Add
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
};

