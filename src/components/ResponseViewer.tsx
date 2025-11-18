import { CheckCircle2, XCircle, Clock, Database } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

interface ResponseViewerProps {
  status?: number;
  statusText?: string;
  time?: number;
  size?: number;
  data?: string;
  headers?: Record<string, string>;
}

export const ResponseViewer = ({
  status,
  statusText,
  time,
  size,
  data,
  headers,
}: ResponseViewerProps) => {
  const getStatusColor = (status?: number) => {
    if (!status) return "bg-muted text-muted-foreground";
    if (status >= 200 && status < 300) return "bg-success text-success-foreground";
    if (status >= 400) return "bg-destructive text-destructive-foreground";
    return "bg-warning text-warning-foreground";
  };

  const formatJson = (json: string) => {
    try {
      return JSON.stringify(JSON.parse(json), null, 2);
    } catch {
      return json;
    }
  };

  return (
    <div className="flex-1 flex flex-col border-l border-border h-screen">
      <div className="p-4 border-b border-border bg-card">
        <div className="flex items-center gap-4">
          {status ? (
            <>
              <Badge className={`${getStatusColor(status)} gap-1`}>
                {status >= 200 && status < 300 ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <XCircle className="h-3 w-3" />
                )}
                {status} {statusText}
              </Badge>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>{time}ms</span>
              </div>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Database className="h-4 w-4" />
                <span>{size} bytes</span>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">No response yet</p>
          )}
        </div>
      </div>

      <Tabs defaultValue="body" className="flex-1 flex flex-col">
        <TabsList className="mx-4 mt-4 bg-secondary w-fit">
          <TabsTrigger value="body">Response</TabsTrigger>
          <TabsTrigger value="headers">Headers</TabsTrigger>
        </TabsList>

        <TabsContent value="body" className="flex-1 p-4 overflow-auto">
          {data ? (
            <pre className="bg-code-background text-foreground font-mono text-sm p-4 rounded-md border border-border overflow-auto">
              {formatJson(data)}
            </pre>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Send a request to see the response
            </div>
          )}
        </TabsContent>

        <TabsContent value="headers" className="flex-1 p-4 overflow-auto">
          {headers ? (
            <div className="space-y-2">
              {Object.entries(headers).map(([key, value]) => (
                <div
                  key={key}
                  className="flex gap-4 p-2 rounded-md bg-secondary border border-border"
                >
                  <span className="font-mono text-sm font-semibold text-primary min-w-[200px]">
                    {key}:
                  </span>
                  <span className="font-mono text-sm text-foreground">{value}</span>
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
