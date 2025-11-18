import { useState } from "react";
import { RequestSidebar } from "@/components/RequestSidebar";
import { RequestEditor } from "@/components/RequestEditor";
import { ResponseViewer } from "@/components/ResponseViewer";
import { toast } from "sonner";

interface Request {
  id: string;
  name: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;
}

const Index = () => {
  const [requests, setRequests] = useState<Request[]>([
    {
      id: "1",
      name: "Get Users",
      method: "GET",
      url: "https://jsonplaceholder.typicode.com/users",
    },
    {
      id: "2",
      name: "Create Post",
      method: "POST",
      url: "https://jsonplaceholder.typicode.com/posts",
    },
    {
      id: "3",
      name: "Update User",
      method: "PUT",
      url: "https://jsonplaceholder.typicode.com/users/1",
    },
  ]);

  const [activeRequestId, setActiveRequestId] = useState<string | null>("1");
  const [response, setResponse] = useState<{
    status?: number;
    statusText?: string;
    time?: number;
    size?: number;
    data?: string;
    headers?: Record<string, string>;
  }>({});

  const activeRequest = requests.find((r) => r.id === activeRequestId);

  const handleNewRequest = () => {
    const newRequest: Request = {
      id: Date.now().toString(),
      name: "New Request",
      method: "GET",
      url: "",
    };
    setRequests([...requests, newRequest]);
    setActiveRequestId(newRequest.id);
    toast.success("New request created");
  };

  const handleMethodChange = (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") => {
    if (!activeRequest) return;
    setRequests(
      requests.map((r) => (r.id === activeRequest.id ? { ...r, method } : r))
    );
  };

  const handleUrlChange = (url: string) => {
    if (!activeRequest) return;
    setRequests(requests.map((r) => (r.id === activeRequest.id ? { ...r, url } : r)));
  };

  const handleSend = async () => {
    if (!activeRequest || !activeRequest.url) {
      toast.error("Please enter a URL");
      return;
    }

    const startTime = performance.now();
    
    try {
      const res = await fetch(activeRequest.url, {
        method: activeRequest.method,
      });

      const endTime = performance.now();
      const time = Math.round(endTime - startTime);
      const data = await res.text();
      const size = new Blob([data]).size;

      const headers: Record<string, string> = {};
      res.headers.forEach((value, key) => {
        headers[key] = value;
      });

      setResponse({
        status: res.status,
        statusText: res.statusText,
        time,
        size,
        data,
        headers,
      });

      toast.success("Request completed");
    } catch (error) {
      toast.error("Request failed: " + (error as Error).message);
      setResponse({
        status: 0,
        statusText: "Error",
        data: JSON.stringify({ error: (error as Error).message }),
      });
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <RequestSidebar
        requests={requests}
        activeRequestId={activeRequestId}
        onSelectRequest={setActiveRequestId}
        onNewRequest={handleNewRequest}
      />
      {activeRequest && (
        <RequestEditor
          method={activeRequest.method}
          url={activeRequest.url}
          onMethodChange={handleMethodChange}
          onUrlChange={handleUrlChange}
          onSend={handleSend}
        />
      )}
      <ResponseViewer {...response} />
    </div>
  );
};

export default Index;
