import { useEffect, useState } from "react";
import type {
  CreateFrameResponse,
  Frame,
  HealthResponse,
  ListFramesResponse,
} from "@framewise/shared";

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json() as Promise<HealthResponse>)
      .then(setHealth)
      .catch(() => setError("Could not reach the API"));

    fetch("/api/frames")
      .then((res) => res.json() as Promise<ListFramesResponse>)
      .then((data) => setFrames(data.frames))
      .catch(() => setError("Could not load frames"));
  }, []);

  async function addFrame(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    try {
      const res = await fetch("/api/frames", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = (await res.json()) as CreateFrameResponse;
      setFrames((prev) => [...prev, data.frame]);
      setTitle("");
    } catch {
      setError("Could not create frame");
    }
  }

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", maxWidth: 640, margin: "3rem auto", padding: "0 1rem" }}>
      <h1>Framewise</h1>
      <p>
        API status:{" "}
        <strong>{health ? `${health.status} (${health.service})` : "…"}</strong>
      </p>

      <form onSubmit={addFrame} style={{ display: "flex", gap: "0.5rem", margin: "1.5rem 0" }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New frame title"
          style={{ flex: 1, padding: "0.5rem" }}
        />
        <button type="submit">Add</button>
      </form>

      {error && <p style={{ color: "crimson" }}>{error}</p>}

      <ul>
        {frames.map((frame) => (
          <li key={frame.id}>
            {frame.title}{" "}
            <small style={{ color: "#888" }}>
              {new Date(frame.createdAt).toLocaleString()}
            </small>
          </li>
        ))}
        {frames.length === 0 && <li style={{ color: "#888" }}>No frames yet.</li>}
      </ul>
    </main>
  );
}
