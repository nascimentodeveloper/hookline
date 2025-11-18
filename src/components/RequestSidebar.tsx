import { Plus, Folder, FileText, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Request {
  id: string;
  name: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;
}

interface RequestSidebarProps {
  requests: Request[];
  activeRequestId: string | null;
  onSelectRequest: (id: string) => void;
  onNewRequest: () => void;
}

const methodColors = {
  GET: "text-success",
  POST: "text-warning",
  PUT: "text-primary",
  DELETE: "text-destructive",
  PATCH: "text-accent",
};

export const RequestSidebar = ({
  requests,
  activeRequestId,
  onSelectRequest,
  onNewRequest,
}: RequestSidebarProps) => {
  return (
    <div className="w-64 bg-sidebar border-r border-border flex flex-col h-screen">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Hookline</h2>
          <Button onClick={onNewRequest} size="sm" className="h-8">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search requests..."
            className="pl-9 bg-secondary border-border"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          <div className="mb-2 px-2 py-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Folder className="h-3 w-3" />
            <span>All Requests</span>
          </div>
          {requests.map((request) => (
            <button
              key={request.id}
              onClick={() => onSelectRequest(request.id)}
              className={`w-full px-3 py-2 rounded-md flex items-center gap-2 transition-smooth hover:bg-secondary ${
                activeRequestId === request.id ? "bg-secondary" : ""
              }`}
            >
              <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 text-left overflow-hidden">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-mono font-semibold ${
                      methodColors[request.method]
                    }`}
                  >
                    {request.method}
                  </span>
                  <span className="text-sm text-foreground truncate">
                    {request.name}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};
