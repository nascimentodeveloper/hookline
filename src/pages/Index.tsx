/**
 * Página principal do Hookline
 * Integra todos os componentes e gerencia o estado da aplicação
 */

import { useEffect, useState } from "react";
import { RequestSidebar } from "@/components/RequestSidebar";
import { RequestEditor } from "@/components/RequestEditor";
import { ResponseViewer } from "@/components/ResponseViewer";
import { SettingsDialog } from "@/components/SettingsDialog";
import { EnvironmentManager } from "@/components/EnvironmentManager";
import { ExportImportDialog } from "@/components/ExportImportDialog";
import { HistoryViewer } from "@/components/HistoryViewer";
import { useAppStore } from "@/store/useAppStore";
import { HttpResponse } from "@/types";
import { toast } from "sonner";

const Index = () => {
  const { loadData, activeRequestId, requests, isLoading } = useAppStore();
  const [response, setResponse] = useState<HttpResponse | undefined>();

  // Carrega dados do IndexedDB ao montar
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Cria um request inicial se não houver nenhum
  useEffect(() => {
    if (!isLoading && requests.length === 0) {
      useAppStore.getState().addRequest({
        name: "New Request",
        method: "GET",
        url: "https://jsonplaceholder.typicode.com/users",
        headers: [],
        queryParams: [],
        bodyType: "none",
        body: "",
        formData: [],
        auth: { type: "none" },
        preRequestScript: { enabled: false, code: "" },
        postRequestScript: { enabled: false, code: "" },
      });
    }
  }, [isLoading, requests.length]);

  const handleResponse = (newResponse: HttpResponse) => {
    setResponse(newResponse);
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading Hookline...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <RequestSidebar />
      <div className="flex-1 flex flex-col">
        {/* Header com controles */}
        <div className="h-12 border-b border-border bg-card flex items-center justify-end gap-2 px-4">
          <HistoryViewer />
          <EnvironmentManager />
          <ExportImportDialog />
          <SettingsDialog />
        </div>
        {/* Área principal */}
        <div className="flex-1 flex overflow-hidden">
          {activeRequestId ? (
            <RequestEditor requestId={activeRequestId} onResponse={handleResponse} />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p className="text-muted-foreground mb-4">Select a request to get started</p>
                <p className="text-sm text-muted-foreground">
                  Or create a new request from the sidebar
                </p>
              </div>
            </div>
          )}
          <ResponseViewer response={response} />
        </div>
      </div>
    </div>
  );
};

export default Index;
