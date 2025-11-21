/**
 * Dialog de Configurações do Usuário
 * Gerencia tema, timeout, retries, proxy, etc.
 */

import { useState } from "react";
import { Settings } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTheme } from "next-themes";
import { useAppStore } from "@/store/useAppStore";
import { UserSettings } from "@/types";
import { toast } from "sonner";

export const SettingsDialog = () => {
  const { settings, updateSettings } = useAppStore();
  const { setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [localSettings, setLocalSettings] = useState<UserSettings>(settings);

  const handleSave = async () => {
    await updateSettings(localSettings);
    setTheme(localSettings.theme);
    toast.success("Settings saved");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Configure your Hookline preferences</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Theme */}
          <div className="space-y-2">
            <Label>Theme</Label>
            <Select
              value={localSettings.theme}
              onValueChange={(v) =>
                setLocalSettings({ ...localSettings, theme: v as "light" | "dark" | "system" })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Timeout */}
          <div className="space-y-2">
            <Label>Request Timeout (ms)</Label>
            <Input
              type="number"
              value={localSettings.timeout}
              onChange={(e) =>
                setLocalSettings({ ...localSettings, timeout: parseInt(e.target.value) || 30000 })
              }
              min={1000}
              step={1000}
            />
            <p className="text-xs text-muted-foreground">
              Maximum time to wait for a response (in milliseconds)
            </p>
          </div>

          {/* Retries */}
          <div className="space-y-2">
            <Label>Retries</Label>
            <Input
              type="number"
              value={localSettings.retries}
              onChange={(e) =>
                setLocalSettings({ ...localSettings, retries: parseInt(e.target.value) || 0 })
              }
              min={0}
              max={10}
            />
            <p className="text-xs text-muted-foreground">
              Number of automatic retries on failure
            </p>
          </div>

          {/* Follow Redirects */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Follow Redirects</Label>
              <p className="text-xs text-muted-foreground">
                Automatically follow HTTP redirects
              </p>
            </div>
            <Switch
              checked={localSettings.followRedirects}
              onCheckedChange={(checked) =>
                setLocalSettings({ ...localSettings, followRedirects: checked })
              }
            />
          </div>

          {/* Validate SSL */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Validate SSL</Label>
              <p className="text-xs text-muted-foreground">
                Verify SSL certificates
              </p>
            </div>
            <Switch
              checked={localSettings.validateSSL}
              onCheckedChange={(checked) =>
                setLocalSettings({ ...localSettings, validateSSL: checked })
              }
            />
          </div>

          {/* Proxy */}
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Use Proxy</Label>
                <p className="text-xs text-muted-foreground">
                  Route requests through a proxy server
                </p>
              </div>
              <Switch
                checked={localSettings.proxy?.enabled || false}
                onCheckedChange={(checked) =>
                  setLocalSettings({
                    ...localSettings,
                    proxy: {
                      ...localSettings.proxy,
                      enabled: checked,
                      host: localSettings.proxy?.host || "",
                      port: localSettings.proxy?.port || 8080,
                    },
                  })
                }
              />
            </div>

            {localSettings.proxy?.enabled && (
              <div className="space-y-2 pl-4 border-l">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>Host</Label>
                    <Input
                      value={localSettings.proxy.host}
                      onChange={(e) =>
                        setLocalSettings({
                          ...localSettings,
                          proxy: { ...localSettings.proxy!, host: e.target.value },
                        })
                      }
                      placeholder="proxy.example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Port</Label>
                    <Input
                      type="number"
                      value={localSettings.proxy.port}
                      onChange={(e) =>
                        setLocalSettings({
                          ...localSettings,
                          proxy: { ...localSettings.proxy!, port: parseInt(e.target.value) || 8080 },
                        })
                      }
                      placeholder="8080"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Username (optional)</Label>
                  <Input
                    value={localSettings.proxy.username || ""}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        proxy: { ...localSettings.proxy!, username: e.target.value },
                      })
                    }
                    placeholder="Username"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password (optional)</Label>
                  <Input
                    type="password"
                    value={localSettings.proxy.password || ""}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        proxy: { ...localSettings.proxy!, password: e.target.value },
                      })
                    }
                    placeholder="Password"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

