/**
 * Editor completo de Requests HTTP
 * Suporta headers, body, params, auth, scripts pré/pós-request
 */

import { useEffect, useState } from "react";
import { Send, Plus, Trash2, Code, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/store/useAppStore";
import { HttpRequest, Header, QueryParam, FormDataItem, BodyType, AuthType } from "@/types";
import { executeRequest } from "@/lib/requestExecutor";
import { toast } from "sonner";

interface RequestEditorProps {
  requestId: string;
  onResponse: (response: any) => void;
}

export const RequestEditor = ({ requestId, onResponse }: RequestEditorProps) => {
  const { requests, updateRequest, saveRequest, settings, environments, collections, activeEnvironmentId, activeCollectionId } = useAppStore();
  const request = requests.find((r) => r.id === requestId);

  const [isSending, setIsSending] = useState(false);

  // Estados locais para edição
  const [name, setName] = useState(request?.name || "");
  const [method, setMethod] = useState<HttpRequest["method"]>(request?.method || "GET");
  const [url, setUrl] = useState(request?.url || "");
  const [headers, setHeaders] = useState<Header[]>(request?.headers || [{ id: "1", key: "", value: "", enabled: true }]);
  const [queryParams, setQueryParams] = useState<QueryParam[]>(request?.queryParams || []);
  const [bodyType, setBodyType] = useState<BodyType>(request?.bodyType || "none");
  const [body, setBody] = useState(request?.body || "");
  const [formData, setFormData] = useState<FormDataItem[]>(request?.formData || []);
  const [authType, setAuthType] = useState<AuthType>(request?.auth?.type || "none");
  const [authConfig, setAuthConfig] = useState(request?.auth || { type: "none" });
  const [preRequestScript, setPreRequestScript] = useState(request?.preRequestScript || { enabled: false, code: "" });
  const [postRequestScript, setPostRequestScript] = useState(request?.postRequestScript || { enabled: false, code: "" });

  // Sincroniza com request quando muda
  useEffect(() => {
    if (request) {
      setName(request.name);
      setMethod(request.method);
      setUrl(request.url);
      setHeaders(request.headers.length > 0 ? request.headers : [{ id: "1", key: "", value: "", enabled: true }]);
      setQueryParams(request.queryParams);
      setBodyType(request.bodyType);
      setBody(request.body);
      setFormData(request.formData);
      setAuthType(request.auth.type);
      setAuthConfig(request.auth);
      setPreRequestScript(request.preRequestScript);
      setPostRequestScript(request.postRequestScript);
    }
  }, [request]);

  // Salva automaticamente após delay
  useEffect(() => {
    if (!request) return;

    const timeoutId = setTimeout(() => {
      const updated: HttpRequest = {
        ...request,
        name,
        method,
        url,
        headers: headers.filter((h) => h.key || h.value),
        queryParams,
        bodyType,
        body,
        formData,
        auth: authConfig,
        preRequestScript,
        postRequestScript,
        updatedAt: Date.now(),
      };
      saveRequest(updated);
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [name, method, url, headers, queryParams, bodyType, body, formData, authConfig, preRequestScript, postRequestScript, request, saveRequest]);

  if (!request) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground">No request selected</p>
      </div>
    );
  }

  const activeEnvironment = environments.find((e) => e.id === activeEnvironmentId);
  const activeCollection = collections.find((c) => c.id === activeCollectionId);

  const handleSend = async () => {
    if (!url.trim()) {
      toast.error("Please enter a URL");
      return;
    }

    setIsSending(true);
    try {
      const updatedRequest: HttpRequest = {
        ...request,
        name,
        method,
        url,
        headers: headers.filter((h) => h.key || h.value),
        queryParams,
        bodyType,
        body,
        formData,
        auth: authConfig,
        preRequestScript,
        postRequestScript,
        updatedAt: Date.now(),
      };

      await saveRequest(updatedRequest);

      const response = await executeRequest(
        updatedRequest,
        settings,
        activeEnvironment,
        activeCollection,
        environments
      );

      // Salva no histórico
      await useAppStore.getState().addHistory({
        requestId: updatedRequest.id,
        response,
        executedAt: Date.now(),
      });

      onResponse(response);
      toast.success("Request completed");
    } catch (error: any) {
      toast.error("Request failed: " + error.message);
      onResponse({
        status: 0,
        statusText: "Error",
        body: JSON.stringify({ error: error.message }),
        headers: {},
        time: 0,
        size: 0,
      });
    } finally {
      setIsSending(false);
    }
  };

  const addHeader = () => {
    setHeaders([...headers, { id: `${Date.now()}`, key: "", value: "", enabled: true }]);
  };

  const updateHeader = (id: string, field: "key" | "value" | "enabled", value: string | boolean) => {
    setHeaders(headers.map((h) => (h.id === id ? { ...h, [field]: value } : h)));
  };

  const removeHeader = (id: string) => {
    setHeaders(headers.filter((h) => h.id !== id));
  };

  const addQueryParam = () => {
    setQueryParams([...queryParams, { id: `${Date.now()}`, key: "", value: "", enabled: true }]);
  };

  const updateQueryParam = (id: string, field: "key" | "value" | "enabled", value: string | boolean) => {
    setQueryParams(queryParams.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const removeQueryParam = (id: string) => {
    setQueryParams(queryParams.filter((p) => p.id !== id));
  };

  const addFormDataItem = () => {
    setFormData([...formData, { id: `${Date.now()}`, key: "", value: "", type: "text", enabled: true }]);
  };

  const updateFormDataItem = (id: string, field: "key" | "value" | "type" | "enabled", value: string | boolean) => {
    setFormData(formData.map((f) => (f.id === id ? { ...f, [field]: value } : f)));
  };

  const removeFormDataItem = (id: string) => {
    setFormData(formData.filter((f) => f.id !== id));
  };

  const updateAuthConfig = (updates: Partial<typeof authConfig>) => {
    setAuthConfig({ ...authConfig, ...updates });
  };

  return (
    <div className="flex-1 flex flex-col h-screen">
      <div className="p-4 border-b border-border bg-card">
        <div className="flex gap-2 mb-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Request Name"
            className="flex-1 bg-secondary border-border"
          />
        </div>
        <div className="flex gap-2">
          <Select value={method} onValueChange={(v) => setMethod(v as HttpRequest["method"])}>
            <SelectTrigger className="w-32 bg-secondary border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="GET">GET</SelectItem>
              <SelectItem value="POST">POST</SelectItem>
              <SelectItem value="PUT">PUT</SelectItem>
              <SelectItem value="DELETE">DELETE</SelectItem>
              <SelectItem value="PATCH">PATCH</SelectItem>
              <SelectItem value="HEAD">HEAD</SelectItem>
              <SelectItem value="OPTIONS">OPTIONS</SelectItem>
            </SelectContent>
          </Select>
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://api.example.com/endpoint"
            className="flex-1 bg-secondary border-border font-mono"
          />
          <Button onClick={handleSend} disabled={isSending} className="gap-2">
            <Send className="h-4 w-4" />
            {isSending ? "Sending..." : "Send"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="headers" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="mx-4 mt-4 bg-secondary w-fit">
          <TabsTrigger value="headers">Headers</TabsTrigger>
          <TabsTrigger value="body">Body</TabsTrigger>
          <TabsTrigger value="params">Params</TabsTrigger>
          <TabsTrigger value="auth">Auth</TabsTrigger>
          <TabsTrigger value="scripts">Scripts</TabsTrigger>
        </TabsList>

        <TabsContent value="headers" className="flex-1 p-4 overflow-auto">
          <div className="space-y-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">
                {headers.filter((h) => h.key).length} headers
              </span>
              <Button onClick={addHeader} size="sm" variant="outline" className="gap-2">
                <Plus className="h-3 w-3" />
                Add Header
              </Button>
            </div>
            {headers.map((header) => (
              <div key={header.id} className="flex gap-2 items-center">
                <Switch
                  checked={header.enabled}
                  onCheckedChange={(checked) => updateHeader(header.id, "enabled", checked)}
                />
                <Input
                  placeholder="Key"
                  value={header.key}
                  onChange={(e) => updateHeader(header.id, "key", e.target.value)}
                  className="flex-1 bg-secondary border-border font-mono text-sm"
                />
                <Input
                  placeholder="Value"
                  value={header.value}
                  onChange={(e) => updateHeader(header.id, "value", e.target.value)}
                  className="flex-1 bg-secondary border-border font-mono text-sm"
                />
                <Button
                  onClick={() => removeHeader(header.id)}
                  size="icon"
                  variant="ghost"
                  className="flex-shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="body" className="flex-1 p-4 overflow-auto">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Label>Body Type</Label>
              <Select value={bodyType} onValueChange={(v) => setBodyType(v as BodyType)}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="form-data">Form Data</SelectItem>
                  <SelectItem value="x-www-form-urlencoded">x-www-form-urlencoded</SelectItem>
                  <SelectItem value="raw">Raw</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {bodyType === "none" && (
              <p className="text-muted-foreground text-sm">No body for this request</p>
            )}

            {bodyType === "json" && (
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder='{\n  "key": "value"\n}'
                className="w-full min-h-[300px] bg-code-background text-foreground font-mono text-sm p-4 rounded-md border border-border resize-none"
              />
            )}

            {bodyType === "raw" && (
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Raw body content"
                className="w-full min-h-[300px] bg-code-background text-foreground font-mono text-sm p-4 rounded-md border border-border resize-none"
              />
            )}

            {(bodyType === "form-data" || bodyType === "x-www-form-urlencoded") && (
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">
                    {formData.filter((f) => f.key).length} items
                  </span>
                  <Button onClick={addFormDataItem} size="sm" variant="outline" className="gap-2">
                    <Plus className="h-3 w-3" />
                    Add Item
                  </Button>
                </div>
                {formData.map((item) => (
                  <div key={item.id} className="flex gap-2 items-center">
                    <Switch
                      checked={item.enabled}
                      onCheckedChange={(checked) => updateFormDataItem(item.id, "enabled", checked)}
                    />
                    <Input
                      placeholder="Key"
                      value={item.key}
                      onChange={(e) => updateFormDataItem(item.id, "key", e.target.value)}
                      className="flex-1 bg-secondary border-border font-mono text-sm"
                    />
                    {bodyType === "form-data" && (
                      <Select
                        value={item.type}
                        onValueChange={(v) => updateFormDataItem(item.id, "type", v)}
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">Text</SelectItem>
                          <SelectItem value="file">File</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    <Input
                      placeholder="Value"
                      value={item.value}
                      onChange={(e) => updateFormDataItem(item.id, "value", e.target.value)}
                      className="flex-1 bg-secondary border-border font-mono text-sm"
                    />
                    <Button
                      onClick={() => removeFormDataItem(item.id)}
                      size="icon"
                      variant="ghost"
                      className="flex-shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="params" className="flex-1 p-4 overflow-auto">
          <div className="space-y-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">
                {queryParams.filter((p) => p.key).length} parameters
              </span>
              <Button onClick={addQueryParam} size="sm" variant="outline" className="gap-2">
                <Plus className="h-3 w-3" />
                Add Param
              </Button>
            </div>
            {queryParams.map((param) => (
              <div key={param.id} className="flex gap-2 items-center">
                <Switch
                  checked={param.enabled}
                  onCheckedChange={(checked) => updateQueryParam(param.id, "enabled", checked)}
                />
                <Input
                  placeholder="Key"
                  value={param.key}
                  onChange={(e) => updateQueryParam(param.id, "key", e.target.value)}
                  className="flex-1 bg-secondary border-border font-mono text-sm"
                />
                <Input
                  placeholder="Value"
                  value={param.value}
                  onChange={(e) => updateQueryParam(param.id, "value", e.target.value)}
                  className="flex-1 bg-secondary border-border font-mono text-sm"
                />
                <Button
                  onClick={() => removeQueryParam(param.id)}
                  size="icon"
                  variant="ghost"
                  className="flex-shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="auth" className="flex-1 p-4 overflow-auto">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Label>Auth Type</Label>
              <Select value={authType} onValueChange={(v) => {
                setAuthType(v as AuthType);
                const newConfig: any = { type: v };
                if (v === "basic") newConfig.basic = { username: "", password: "" };
                if (v === "bearer") newConfig.bearer = { token: "" };
                if (v === "api-key") newConfig.apiKey = { key: "", value: "", location: "header" };
                if (v === "oauth2") newConfig.oauth2 = { tokenUrl: "", clientId: "", clientSecret: "", scope: "", grantType: "client_credentials" };
                setAuthConfig(newConfig);
              }}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="basic">Basic Auth</SelectItem>
                  <SelectItem value="bearer">Bearer Token</SelectItem>
                  <SelectItem value="api-key">API Key</SelectItem>
                  <SelectItem value="oauth2">OAuth 2.0</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {authType === "basic" && authConfig.basic && (
              <div className="space-y-2">
                <div>
                  <Label>Username</Label>
                  <Input
                    value={authConfig.basic.username}
                    onChange={(e) => updateAuthConfig({ basic: { ...authConfig.basic!, username: e.target.value } })}
                    placeholder="Username"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Password</Label>
                  <Input
                    type="password"
                    value={authConfig.basic.password}
                    onChange={(e) => updateAuthConfig({ basic: { ...authConfig.basic!, password: e.target.value } })}
                    placeholder="Password"
                    className="mt-1"
                  />
                </div>
              </div>
            )}

            {authType === "bearer" && authConfig.bearer && (
              <div>
                <Label>Token</Label>
                <Input
                  value={authConfig.bearer.token}
                  onChange={(e) => updateAuthConfig({ bearer: { token: e.target.value } })}
                  placeholder="Bearer token"
                  className="mt-1"
                />
              </div>
            )}

            {authType === "api-key" && authConfig.apiKey && (
              <div className="space-y-2">
                <div>
                  <Label>Key</Label>
                  <Input
                    value={authConfig.apiKey.key}
                    onChange={(e) => updateAuthConfig({ apiKey: { ...authConfig.apiKey!, key: e.target.value } })}
                    placeholder="API Key name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Value</Label>
                  <Input
                    value={authConfig.apiKey.value}
                    onChange={(e) => updateAuthConfig({ apiKey: { ...authConfig.apiKey!, value: e.target.value } })}
                    placeholder="API Key value"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Location</Label>
                  <Select
                    value={authConfig.apiKey.location}
                    onValueChange={(v) => updateAuthConfig({ apiKey: { ...authConfig.apiKey!, location: v as "header" | "query" } })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="header">Header</SelectItem>
                      <SelectItem value="query">Query Parameter</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {authType === "oauth2" && authConfig.oauth2 && (
              <div className="space-y-2">
                <div>
                  <Label>Token URL</Label>
                  <Input
                    value={authConfig.oauth2.tokenUrl}
                    onChange={(e) => updateAuthConfig({ oauth2: { ...authConfig.oauth2!, tokenUrl: e.target.value } })}
                    placeholder="https://oauth.example.com/token"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Client ID</Label>
                  <Input
                    value={authConfig.oauth2.clientId}
                    onChange={(e) => updateAuthConfig({ oauth2: { ...authConfig.oauth2!, clientId: e.target.value } })}
                    placeholder="Client ID"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Client Secret</Label>
                  <Input
                    type="password"
                    value={authConfig.oauth2.clientSecret}
                    onChange={(e) => updateAuthConfig({ oauth2: { ...authConfig.oauth2!, clientSecret: e.target.value } })}
                    placeholder="Client Secret"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Scope</Label>
                  <Input
                    value={authConfig.oauth2.scope}
                    onChange={(e) => updateAuthConfig({ oauth2: { ...authConfig.oauth2!, scope: e.target.value } })}
                    placeholder="read write"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Grant Type</Label>
                  <Select
                    value={authConfig.oauth2.grantType}
                    onValueChange={(v) => updateAuthConfig({ oauth2: { ...authConfig.oauth2!, grantType: v as any } })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="client_credentials">Client Credentials</SelectItem>
                      <SelectItem value="authorization_code">Authorization Code</SelectItem>
                      <SelectItem value="password">Password</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="scripts" className="flex-1 p-4 overflow-auto">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  <Label>Pre-request Script</Label>
                </div>
                <Switch
                  checked={preRequestScript.enabled}
                  onCheckedChange={(checked) => setPreRequestScript({ ...preRequestScript, enabled: checked })}
                />
              </div>
              <Textarea
                value={preRequestScript.code}
                onChange={(e) => setPreRequestScript({ ...preRequestScript, code: e.target.value })}
                placeholder="// JavaScript code to run before request&#10;// Access: request, environment, variables"
                className="w-full min-h-[200px] bg-code-background text-foreground font-mono text-sm p-4 rounded-md border border-border resize-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  <Label>Post-request Script</Label>
                </div>
                <Switch
                  checked={postRequestScript.enabled}
                  onCheckedChange={(checked) => setPostRequestScript({ ...postRequestScript, enabled: checked })}
                />
              </div>
              <Textarea
                value={postRequestScript.code}
                onChange={(e) => setPostRequestScript({ ...postRequestScript, code: e.target.value })}
                placeholder="// JavaScript code to run after request&#10;// Access: request, response, environment, variables"
                className="w-full min-h-[200px] bg-code-background text-foreground font-mono text-sm p-4 rounded-md border border-border resize-none"
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
