/**
 * Sidebar de Requests e Coleções
 * Suporta organização hierárquica, drag and drop, busca e gerenciamento
 */

import { useState, useMemo } from "react";
import {
  Plus,
  Folder,
  FolderOpen,
  FileText,
  Search,
  MoreVertical,
  Trash2,
  Copy,
  Edit,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAppStore } from "@/store/useAppStore";
import { HttpRequest, Collection } from "@/types";
import { toast } from "sonner";

const methodColors: Record<string, string> = {
  GET: "text-green-500",
  POST: "text-blue-500",
  PUT: "text-yellow-500",
  DELETE: "text-red-500",
  PATCH: "text-purple-500",
  HEAD: "text-gray-500",
  OPTIONS: "text-gray-500",
};

export const RequestSidebar = () => {
  const {
    requests,
    collections,
    activeRequestId,
    activeCollectionId,
    setActiveRequest,
    setActiveCollection,
    addRequest,
    updateRequest,
    deleteRequest,
    duplicateRequest,
    addCollection,
    deleteCollection,
    updateCollection,
    addRequestToCollection,
    removeRequestFromCollection,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set());
  const [renameTarget, setRenameTarget] = useState<{
    type: "request" | "collection";
    id: string;
    name: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "request" | "collection";
    id: string;
    name: string;
  } | null>(null);
  const [newName, setNewName] = useState("");

  // Filtra requests e coleções baseado na busca
  const filteredRequests = useMemo(() => {
    if (!searchQuery) return requests;
    const query = searchQuery.toLowerCase();
    return requests.filter(
      (r) =>
        r.name.toLowerCase().includes(query) ||
        r.url.toLowerCase().includes(query) ||
        r.method.toLowerCase().includes(query)
    );
  }, [requests, searchQuery]);

  const filteredCollections = useMemo(() => {
    if (!searchQuery) return collections;
    const query = searchQuery.toLowerCase();
    return collections.filter((c) => c.name.toLowerCase().includes(query));
  }, [collections, searchQuery]);

  // Organiza coleções hierarquicamente
  const rootCollections = useMemo(() => {
    return filteredCollections.filter((c) => !c.parentId);
  }, [filteredCollections]);

  const getChildCollections = (parentId: string) => {
    return filteredCollections.filter((c) => c.parentId === parentId);
  };

  const getRequestsInCollection = (collectionId: string) => {
    const collection = collections.find((c) => c.id === collectionId);
    if (!collection) return [];
    return filteredRequests.filter((r) => collection.requestIds.includes(r.id));
  };

  const handleNewRequest = async (targetCollectionId?: string) => {
    const newRequest: Omit<HttpRequest, "id" | "createdAt" | "updatedAt"> = {
      name: "New Request",
      method: "GET",
      url: "",
      headers: [],
      queryParams: [],
      bodyType: "none",
      body: "",
      formData: [],
      auth: { type: "none" },
      preRequestScript: { enabled: false, code: "" },
      postRequestScript: { enabled: false, code: "" },
    };
    const newId = await addRequest(newRequest);

    const destinationCollection = targetCollectionId ?? activeCollectionId;

    if (destinationCollection) {
      await moveRequestToCollection(newId, destinationCollection, false);
      setActiveCollection(destinationCollection);
    }

    toast.success("New request created");
  };

  const handleNewCollection = async (parentId?: string) => {
    const parentCollection = parentId ? collections.find((c) => c.id === parentId) : undefined;
    const newCollection: Omit<Collection, "id" | "createdAt" | "updatedAt"> = {
      name: "New Collection",
      requestIds: [],
      collectionIds: [],
      variables: [],
      parentId,
    };
    const newCollectionId = await addCollection(newCollection);

    if (parentCollection) {
      await updateCollection(parentCollection.id, {
        collectionIds: [...parentCollection.collectionIds, newCollectionId],
      });
      setExpandedCollections((prev) => new Set(prev).add(parentCollection.id));
    }

    setActiveCollection(newCollectionId);
    openRenameDialog("collection", newCollectionId, "New Collection");
    toast.success("New collection created");
  };

  const handleDeleteRequest = (id: string) => {
    const name = requests.find((r) => r.id === id)?.name ?? "Request";
    setDeleteTarget({ type: "request", id, name });
  };

  const handleDuplicateRequest = async (id: string) => {
    await duplicateRequest(id);
    toast.success("Request duplicated");
  };

  const handleDeleteCollection = (id: string) => {
    setDeleteTarget({ type: "collection", id, name: collections.find((c) => c.id === id)?.name ?? "Collection" });
  };

  const openRenameDialog = (type: "request" | "collection", id: string, name: string) => {
    setRenameTarget({ type, id, name });
    setNewName(name);
  };

  const handleRenameSubmit = async () => {
    if (!renameTarget) return;
    const nextName = newName.trim();
    if (!nextName) {
      toast.error("Please enter a name");
      return;
    }

    if (renameTarget.type === "request") {
      await updateRequest(renameTarget.id, { name: nextName });
    } else {
      await updateCollection(renameTarget.id, { name: nextName });
    }

    toast.success("Name updated");
    setRenameTarget(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === "request") {
      await deleteRequest(deleteTarget.id);
      toast.success("Request deleted");
    } else {
      await deleteCollection(deleteTarget.id);
      toast.success("Collection deleted");
    }

    setDeleteTarget(null);
  };

  const toggleCollection = (collectionId: string) => {
    const newExpanded = new Set(expandedCollections);
    if (newExpanded.has(collectionId)) {
      newExpanded.delete(collectionId);
    } else {
      newExpanded.add(collectionId);
    }
    setExpandedCollections(newExpanded);
  };

  const moveRequestToCollection = async (requestId: string, targetCollectionId?: string, showToast = true) => {
    // Remove from all collections first
    const memberships = collections.filter((collection) => collection.requestIds.includes(requestId));
    await Promise.all(
      memberships.map((collection) => removeRequestFromCollection(requestId, collection.id))
    );

    if (targetCollectionId) {
      await addRequestToCollection(requestId, targetCollectionId);
      if (showToast) toast.success("Request moved to collection");
    } else if (showToast) {
      toast.success("Request removed from collection");
    }
  };

  const renderCollection = (collection: Collection, level: number = 0) => {
    const isExpanded = expandedCollections.has(collection.id);
    const childCollections = getChildCollections(collection.id);
    const requestsInCollection = getRequestsInCollection(collection.id);
    const isActive = activeCollectionId === collection.id;

    return (
      <div key={collection.id} className="select-none">
        <Collapsible open={isExpanded} onOpenChange={() => toggleCollection(collection.id)}>
          <CollapsibleTrigger asChild>
            <div
              className={`group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer hover:bg-secondary ${
                isActive ? "bg-secondary" : ""
              }`}
              style={{ paddingLeft: `${8 + level * 16}px` }}
              onClick={(e) => {
                e.stopPropagation();
                setActiveCollection(collection.id);
              }}
            >
              {isExpanded ? (
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-3 w-3 text-muted-foreground" />
              )}
              {isExpanded ? (
                <FolderOpen className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Folder className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="text-sm text-foreground flex-1 truncate">{collection.name}</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreVertical className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNewRequest(collection.id);
                    }}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    New Request
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNewCollection(collection.id);
                    }}
                  >
                    <Folder className="h-4 w-4 mr-2" />
                    New Folder
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      openRenameDialog("collection", collection.id, collection.name);
                    }}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCollection(collection.id);
                    }}
                    className="text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div>
              {requestsInCollection.map((request) => (
                <div
                  key={request.id}
                  className={`group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer hover:bg-secondary ${
                    activeRequestId === request.id ? "bg-secondary" : ""
                  }`}
                  style={{ paddingLeft: `${24 + level * 16}px` }}
                  onClick={() => setActiveRequest(request.id)}
                >
                  <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-mono font-semibold ${methodColors[request.method] || "text-gray-500"}`}
                      >
                        {request.method}
                      </span>
                      <span className="text-sm text-foreground truncate">{request.name}</span>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleDuplicateRequest(request.id)}>
                        <Copy className="h-4 w-4 mr-2" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => openRenameDialog("request", request.id, request.name)}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>Move to...</DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          <DropdownMenuItem onClick={() => moveRequestToCollection(request.id)}>
                            - Root (no folder)
                          </DropdownMenuItem>
                          {collections.map((option) => (
                            <DropdownMenuItem
                              key={option.id}
                              onClick={() => moveRequestToCollection(request.id, option.id)}
                              disabled={option.id === collection.id}
                            >
                              {option.name}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                      <DropdownMenuItem onClick={() => moveRequestToCollection(request.id)}>
                        Remove from this folder
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleDeleteRequest(request.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
              {childCollections.map((child) => renderCollection(child, level + 1))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  };

  // Requests sem coleção
  const requestsWithoutCollection = useMemo(() => {
    const allRequestIdsInCollections = new Set(
      collections.flatMap((c) => c.requestIds)
    );
    return filteredRequests.filter((r) => !allRequestIdsInCollections.has(r.id));
  }, [filteredRequests, collections]);

  return (
    <div className="w-64 bg-sidebar border-r border-border flex flex-col h-screen">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Hookline</h2>
          <div className="flex gap-1">
            <Button
              onClick={() => handleNewRequest(activeCollectionId)}
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
            >
              <FileText className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => handleNewCollection(activeCollectionId)}
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
            >
              <Folder className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search requests..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-secondary border-border"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {/* Coleções raiz */}
          {rootCollections.map((collection) => renderCollection(collection))}

          {/* Requests sem coleção */}
          {requestsWithoutCollection.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 px-2 py-1 flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="h-3 w-3" />
                <span>Unorganized</span>
              </div>
              {requestsWithoutCollection.map((request) => (
                <div
                  key={request.id}
                  className={`group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer hover:bg-secondary ${
                    activeRequestId === request.id ? "bg-secondary" : ""
                  }`}
                  onClick={() => setActiveRequest(request.id)}
                >
                  <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-mono font-semibold ${methodColors[request.method] || "text-gray-500"}`}
                      >
                        {request.method}
                      </span>
                      <span className="text-sm text-foreground truncate">{request.name}</span>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleDuplicateRequest(request.id)}>
                        <Copy className="h-4 w-4 mr-2" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => openRenameDialog("request", request.id, request.name)}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>Move to...</DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          {collections.length === 0 && (
                            <DropdownMenuItem disabled>No collections yet</DropdownMenuItem>
                          )}
                          {collections.map((option) => (
                            <DropdownMenuItem
                              key={option.id}
                              onClick={() => moveRequestToCollection(request.id, option.id)}
                            >
                              {option.name}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleDeleteRequest(request.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </div>
          )}

          {filteredRequests.length === 0 && filteredCollections.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">No requests found</p>
              <Button onClick={handleNewRequest} size="sm" variant="outline" className="mt-4">
                Create Request
              </Button>
            </div>
          )}
        </div>
      </ScrollArea>

      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRenameTarget(null);
            setNewName("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renomear {renameTarget?.type === "collection" ? "coleção" : "requisição"}</DialogTitle>
            <DialogDescription>Escolha um nome descritivo para identificar facilmente.</DialogDescription>
          </DialogHeader>
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleRenameSubmit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteTarget?.type === "collection" ? "collection" : "request"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Essa ação não pode ser desfeita. Ela removerá{" "}
              <span className="font-semibold">{deleteTarget?.name}</span> e todo o conteúdo relacionado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
