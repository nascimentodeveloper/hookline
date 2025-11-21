/**
 * Visualizador de Histórico de Requests
 * Mostra histórico de execuções e permite re-executar
 */

import { useState } from "react";
import { Clock, Play, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useAppStore } from "@/store/useAppStore";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { executeRequest } from "@/lib/requestExecutor";

export const HistoryViewer = () => {
  const {
    history,
    requests,
    clearHistory,
    getHistoryByRequest,
    environments,
    collections,
    activeEnvironmentId,
    activeCollectionId,
    settings,
  } = useAppStore();
  const [open, setOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  const activeEnvironment = environments.find((e) => e.id === activeEnvironmentId);
  const activeCollection = collections.find((c) => c.id === activeCollectionId);

  const displayHistory = selectedRequestId
    ? getHistoryByRequest(selectedRequestId)
    : history.slice(0, 50); // Limita a 50 mais recentes

  const handleReExecute = async (historyItem: typeof history[0]) => {
    const request = requests.find((r) => r.id === historyItem.requestId);
    if (!request) {
      toast.error("Request not found");
      return;
    }

    try {
      const response = await executeRequest(
        request,
        settings,
        activeEnvironment,
        activeCollection,
        environments
      );

      await useAppStore.getState().addHistory({
        requestId: request.id,
        response,
        executedAt: Date.now(),
      });

      toast.success("Request re-executed");
    } catch (error: any) {
      toast.error("Re-execution failed: " + error.message);
    }
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return "bg-green-500";
    if (status >= 400) return "bg-red-500";
    return "bg-yellow-500";
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Clock className="h-4 w-4" />
          History
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Request History</DialogTitle>
          <DialogDescription>
            View and re-execute previous requests
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              {displayHistory.length} {selectedRequestId ? "entries" : "recent entries"}
            </div>
            {history.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  if (confirm("Are you sure you want to clear all history?")) {
                    await clearHistory();
                    toast.success("History cleared");
                  }
                }}
                className="gap-2"
              >
                <Trash2 className="h-3 w-3" />
                Clear All
              </Button>
            )}
          </div>

          <ScrollArea className="h-[500px]">
            {displayHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="h-12 w-12 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No history yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {displayHistory.map((item) => {
                  const request = requests.find((r) => r.id === item.requestId);
                  return (
                    <div
                      key={item.id}
                      className="p-3 border rounded-md hover:bg-secondary transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge
                            className={`${getStatusColor(item.response.status)} text-white`}
                          >
                            {item.response.status}
                          </Badge>
                          <span className="font-medium">
                            {request?.name || "Unknown Request"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {request?.method}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(item.executedAt), { addSuffix: true })}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleReExecute(item)}
                            className="gap-2"
                          >
                            <Play className="h-3 w-3" />
                            Re-run
                          </Button>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground space-y-1">
                        <div>Time: {item.response.time}ms</div>
                        <div>Size: {(item.response.size / 1024).toFixed(2)} KB</div>
                        <div className="truncate">URL: {request?.url}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
};

