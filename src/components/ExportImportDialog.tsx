/**
 * Dialog para Exportar/Importar Coleções
 * Permite exportar e importar dados em formato JSON
 */

import { useState } from "react";
import { Download, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppStore } from "@/store/useAppStore";
import { exportData, importData } from "@/lib/storage";
import { toast } from "sonner";

export const ExportImportDialog = () => {
  const [open, setOpen] = useState(false);
  const [exportDataJson, setExportDataJson] = useState("");
  const [importDataJson, setImportDataJson] = useState("");

  const handleExport = async () => {
    try {
      const data = await exportData();
      const json = JSON.stringify(data, null, 2);
      setExportDataJson(json);

      // Também permite download
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hookline-export-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Data exported successfully");
    } catch (error: any) {
      toast.error("Export failed: " + error.message);
    }
  };

  const handleImport = async () => {
    try {
      const data = JSON.parse(importDataJson);
      await importData(data);
      
      // Recarrega dados
      await useAppStore.getState().loadData();
      
      setImportDataJson("");
      setOpen(false);
      toast.success("Data imported successfully");
    } catch (error: any) {
      toast.error("Import failed: " + error.message);
    }
  };

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await importData(data);
      
      // Recarrega dados
      await useAppStore.getState().loadData();
      
      setOpen(false);
      toast.success("Data imported successfully");
    } catch (error: any) {
      toast.error("Import failed: " + error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Export/Import
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Export / Import Data</DialogTitle>
          <DialogDescription>
            Export your collections, requests, and environments or import from a JSON file
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="export" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="export">Export</TabsTrigger>
            <TabsTrigger value="import">Import</TabsTrigger>
          </TabsList>

          <TabsContent value="export" className="space-y-4">
            <div className="space-y-2">
              <Button onClick={handleExport} className="w-full gap-2">
                <Download className="h-4 w-4" />
                Export All Data
              </Button>
              {exportDataJson && (
                <Textarea
                  value={exportDataJson}
                  readOnly
                  className="min-h-[400px] font-mono text-sm"
                  onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                />
              )}
            </div>
          </TabsContent>

          <TabsContent value="import" className="space-y-4">
            <div className="space-y-2">
              <div>
                <Label htmlFor="file-import" className="sr-only">
                  Import from file
                </Label>
                <input
                  id="file-import"
                  type="file"
                  accept=".json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <Button
                  onClick={() => document.getElementById("file-import")?.click()}
                  variant="outline"
                  className="w-full gap-2"
                >
                  <Upload className="h-4 w-4" />
                  Import from File
                </Button>
              </div>
              <div className="text-center text-sm text-muted-foreground">or</div>
              <Textarea
                value={importDataJson}
                onChange={(e) => setImportDataJson(e.target.value)}
                placeholder="Paste JSON data here..."
                className="min-h-[400px] font-mono text-sm"
              />
              <Button onClick={handleImport} className="w-full gap-2" disabled={!importDataJson.trim()}>
                <Upload className="h-4 w-4" />
                Import Data
              </Button>
              <p className="text-xs text-muted-foreground">
                Warning: Importing will merge with existing data. Duplicate IDs will be overwritten.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

