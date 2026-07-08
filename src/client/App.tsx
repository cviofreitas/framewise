import { useRef, useState } from "react";
import { MAX_UPLOAD_BYTES } from "../shared/types.js";
import { CloseIcon, MusicIcon, UploadIcon } from "./components/icons.js";
import { formatBytes } from "./utils/file.js";
import "./App.css";

type Status =
  | { kind: "idle" }
  | { kind: "uploading" }
  | { kind: "error"; message: string }
  | { kind: "success"; message: string };

export function App() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [response, setResponse] = useState<{
    status: number;
    body: unknown;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function selectFile(next: File) {
    // No client-side validation: the server is the source of truth for what
    // counts as a valid MP3 and how large a file is allowed.
    setFile(next);
    setStatus({ kind: "idle" });
    setResponse(null);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) selectFile(dropped);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status.kind === "uploading") return;
    if (!file) {
      setStatus({ kind: "error", message: "Please choose an MP3 file first." });
      return;
    }
    setStatus({ kind: "uploading" });
    setResponse(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/file-upload", { method: "POST", body });
      const payload = (await res.json().catch(() => null)) as {
        frameCount?: number;
        message?: string;
      } | null;
      setResponse({ status: res.status, body: payload });
      if (!res.ok) {
        throw new Error(payload?.message ?? `Upload failed (${res.status})`);
      }
      setStatus({
        kind: "success",
        message: `${(payload?.frameCount ?? 0).toLocaleString()} frames found in "${file.name}".`,
      });
      setFile(null);
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  }

  return (
    <div className="page">
      <span className="badge">
        <MusicIcon size={14} />
        MP3 Upload
      </span>

      <h1 className="headline">
        Drop Your Track,
        <br />
        We&rsquo;ll Handle the Rest
      </h1>
      <p className="subtitle">
        Upload an MP3 file to get started. Drag &amp; drop it below or browse
        from your device.
      </p>

      <form className="card" onSubmit={onSubmit}>
        {!file ? (
          <div
            className={`dropzone${dragging ? " dragging" : ""}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <span className="dropzone-icon">
              <UploadIcon size={26} />
            </span>
            <span className="dropzone-title">
              Drag &amp; drop your MP3 here
            </span>
            <span className="dropzone-hint">
              or click to browse &middot; max {formatBytes(MAX_UPLOAD_BYTES)}
            </span>
            <input
              ref={inputRef}
              className="visually-hidden"
              type="file"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                if (chosen) selectFile(chosen);
                e.target.value = "";
              }}
            />
          </div>
        ) : (
          <div className="file-row">
            <span className="file-icon">
              <MusicIcon size={18} />
            </span>
            <span className="file-meta">
              <div className="file-name">{file.name}</div>
              <div className="file-size">{formatBytes(file.size)}</div>
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Remove file"
              onClick={() => {
                setFile(null);
                setStatus({ kind: "idle" });
              }}
            >
              <CloseIcon size={16} />
            </button>
          </div>
        )}

        <button
          type="submit"
          className={`submit-btn${!file ? " is-dim" : ""}`}
          aria-disabled={!file || status.kind === "uploading"}
          aria-busy={status.kind === "uploading"}
        >
          {status.kind === "uploading" ? "Uploading…" : "Upload MP3"}
        </button>

        {status.kind === "error" && (
          <p className="status error">{status.message}</p>
        )}
        {status.kind === "success" && (
          <p className="status success">{status.message}</p>
        )}
      </form>

      {response && (
        <section className="response" aria-live="polite">
          <div className="response-head">
            <span>Response</span>
            <span
              className={`response-status s${Math.floor(response.status / 100)}`}
            >
              HTTP {response.status}
            </span>
          </div>
          <pre className="response-body">
            {JSON.stringify(response.body, null, 2)}
          </pre>
        </section>
      )}
    </div>
  );
}
