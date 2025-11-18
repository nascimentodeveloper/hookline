import { useState } from "react";
import { Send, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Header {
  key: string;
  value: string;
}

interface RequestEditorProps {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;
  onMethodChange: (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") => void;
  onUrlChange: (url: string) => void;
  onSend: () => void;
}

export const RequestEditor = ({
  method,
  url,
  onMethodChange,
  onUrlChange,
  onSend,
}: RequestEditorProps) => {
  const [headers, setHeaders] = useState<Header[]>([
    { key: "", value: "" },
  ]);
  const [body, setBody] = useState("");

  const addHeader = () => {
    setHeaders([...headers, { key: "", value: "" }]);
  };

  const updateHeader = (index: number, field: "key" | "value", value: string) => {
    const newHeaders = [...headers];
    newHeaders[index][field] = value;
    setHeaders(newHeaders);
  };

  const removeHeader = (index: number) => {
    setHeaders(headers.filter((_, i) => i !== index));
  };

  return (
    <div className="flex-1 flex flex-col h-screen">
      <div className="p-4 border-b border-border bg-card">
        <div className="flex gap-2">
          <Select value={method} onValueChange={onMethodChange}>
            <SelectTrigger className="w-32 bg-secondary border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border">
              <SelectItem value="GET">GET</SelectItem>
              <SelectItem value="POST">POST</SelectItem>
              <SelectItem value="PUT">PUT</SelectItem>
              <SelectItem value="DELETE">DELETE</SelectItem>
              <SelectItem value="PATCH">PATCH</SelectItem>
            </SelectContent>
          </Select>
          <Input
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://api.example.com/endpoint"
            className="flex-1 bg-secondary border-border font-mono"
          />
          <Button onClick={onSend} className="gap-2">
            <Send className="h-4 w-4" />
            Send
          </Button>
        </div>
      </div>

      <Tabs defaultValue="headers" className="flex-1 flex flex-col">
        <TabsList className="mx-4 mt-4 bg-secondary w-fit">
          <TabsTrigger value="headers">Headers</TabsTrigger>
          <TabsTrigger value="body">Body</TabsTrigger>
          <TabsTrigger value="params">Params</TabsTrigger>
          <TabsTrigger value="auth">Auth</TabsTrigger>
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
            {headers.map((header, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  placeholder="Key"
                  value={header.key}
                  onChange={(e) => updateHeader(index, "key", e.target.value)}
                  className="flex-1 bg-secondary border-border font-mono text-sm"
                />
                <Input
                  placeholder="Value"
                  value={header.value}
                  onChange={(e) => updateHeader(index, "value", e.target.value)}
                  className="flex-1 bg-secondary border-border font-mono text-sm"
                />
                <Button
                  onClick={() => removeHeader(index)}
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
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder='{\n  "key": "value"\n}'
            className="w-full h-full min-h-[300px] bg-code-background text-foreground font-mono text-sm p-4 rounded-md border border-border resize-none focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </TabsContent>

        <TabsContent value="params" className="flex-1 p-4 overflow-auto">
          <p className="text-muted-foreground text-sm">Query parameters will be shown here</p>
        </TabsContent>

        <TabsContent value="auth" className="flex-1 p-4 overflow-auto">
          <p className="text-muted-foreground text-sm">Authentication settings will be shown here</p>
        </TabsContent>
      </Tabs>
    </div>
  );
};
