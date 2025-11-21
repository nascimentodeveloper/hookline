/**
 * Visualizador de Respostas HTTP
 * Suporta múltiplos formatos com syntax highlighting
 */

import { useState, useEffect } from "react";
import { CheckCircle2, XCircle, Clock, Database, Copy, Download } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { HttpResponse } from "@/types";

interface ResponseViewerProps {
  response?: HttpResponse;
}

export const ResponseViewer = ({ response }: ResponseViewerProps) => {
  const [formattedBody, setFormattedBody] = useState("");
  const [bodyType, setBodyType] = useState<"json" | "text" | "xml" | "html" | "unknown">("unknown");

  useEffect(() => {
    if (!response?.body) {
      setFormattedBody("");
      setBodyType("unknown");
      return;
    }

    const body = response.body;
    const contentType = response.headers?.["content-type"] || "";

    // Detecta tipo de conteúdo
    if (contentType.includes("application/json") || body.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(body);
        setFormattedBody(JSON.stringify(parsed, null, 2));
        setBodyType("json");
      } catch {
        setFormattedBody(body);
        setBodyType("text");
      }
    } else if (contentType.includes("application/xml") || contentType.includes("text/xml") || body.trim().startsWith("<")) {
      setFormattedBody(body);
      setBodyType("xml");
    } else if (contentType.includes("text/html") || body.trim().startsWith("<!DOCTYPE") || body.trim().startsWith("<html")) {
      setFormattedBody(body);
      setBodyType("html");
    } else {
      setFormattedBody(body);
      setBodyType("text");
    }
  }, [response]);

  const getStatusColor = (status?: number) => {
    if (!status) return "bg-muted text-muted-foreground";
    if (status >= 200 && status < 300) return "bg-green-500 text-white";
    if (status >= 400) return "bg-red-500 text-white";
    return "bg-yellow-500 text-white";
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const downloadResponse = () => {
    if (!response?.body) return;
    const blob = new Blob([response.body], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `response-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Response downloaded");
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  // Syntax highlighting simples (sem biblioteca externa por enquanto)
  const highlightJson = (json: string) => {
    return json
      .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
        let cls = "text-blue-400";
        if (/^"/.test(match)) {
          if (/:$/.test(match)) {
            cls = "text-purple-400";
          } else {
            cls = "text-green-400";
          }
        } else if (/true|false/.test(match)) {
          cls = "text-orange-400";
        } else if (/null/.test(match)) {
          cls = "text-gray-400";
        }
        return `<span class="${cls}">${match}</span>`;
      });
  };

  const highlightXml = (xml: string) => {
    return xml
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/&lt;(\/?)([\w\s="'-]+)&gt;/g, '<span class="text-blue-400">&lt;$1$2&gt;</span>')
      .replace(/&lt;!\[CDATA\[(.*?)\]\]&gt;/g, '<span class="text-green-400">&lt;![CDATA[$1]]&gt;</span>');
  };

  return (
    <div className="flex-1 flex flex-col border-l border-border h-screen">
      <div className="p-4 border-b border-border bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {response?.status ? (
              <>
                <Badge className={`${getStatusColor(response.status)} gap-1`}>
                  {response.status >= 200 && response.status < 300 ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <XCircle className="h-3 w-3" />
                  )}
                  {response.status} {response.statusText}
                </Badge>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{formatTime(response.time || 0)}</span>
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Database className="h-4 w-4" />
                  <span>{formatSize(response.size || 0)}</span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">No response yet</p>
            )}
          </div>
          {response?.body && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(response.body || "")}
                className="gap-2"
              >
                <Copy className="h-3 w-3" />
                Copy
              </Button>
              <Button size="sm" variant="outline" onClick={downloadResponse} className="gap-2">
                <Download className="h-3 w-3" />
                Download
              </Button>
            </div>
          )}
        </div>
      </div>

      <Tabs defaultValue="body" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="mx-4 mt-4 bg-secondary w-fit">
          <TabsTrigger value="body">Body</TabsTrigger>
          <TabsTrigger value="headers">Headers</TabsTrigger>
        </TabsList>

        <TabsContent value="body" className="flex-1 p-4 overflow-auto">
          {response?.body ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant="outline">{bodyType.toUpperCase()}</Badge>
              </div>
              <pre
                className="bg-code-background text-foreground font-mono text-sm p-4 rounded-md border border-border overflow-auto"
                dangerouslySetInnerHTML={
                  bodyType === "json"
                    ? { __html: highlightJson(formattedBody) }
                    : bodyType === "xml"
                    ? { __html: highlightXml(formattedBody) }
                    : undefined
                }
              >
                {bodyType !== "json" && bodyType !== "xml" ? formattedBody : undefined}
              </pre>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Send a request to see the response
            </div>
          )}
        </TabsContent>

        <TabsContent value="headers" className="flex-1 p-4 overflow-auto">
          {response?.headers && Object.keys(response.headers).length > 0 ? (
            <div className="space-y-2">
              {Object.entries(response.headers).map(([key, value]) => (
                <div
                  key={key}
                  className="flex gap-4 p-2 rounded-md bg-secondary border border-border"
                >
                  <span className="font-mono text-sm font-semibold text-primary min-w-[200px]">
                    {key}:
                  </span>
                  <span className="font-mono text-sm text-foreground break-all">{value}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No headers to display
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
