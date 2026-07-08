# Framewise

An HTTP API that accepts an **MP3 file upload** and responds with the **number
of audio frames** in the file. Written in TypeScript with [Fastify](https://fastify.dev).

```
POST /file-upload   (multipart form-data, field name: "file")
→ 200  { "frameCount": 17502 }
```

A small React + Vite UI is included for convenience, but it is **not required** —
the API is fully usable on its own (see [Testing](#testing-the-application)).

## What it does

- Parses **MPEG Version 1, Audio Layer III** frames by walking the file's frame
  headers directly — no third-party MP3-parsing library is used.
- **Streams** the upload and counts as bytes arrive, so memory stays flat
  regardless of file size (handles large files).
- Skips a leading **ID3v2** metadata tag (e.g. cover art) and the **Xing/Info/VBRI**
  header frame, so the count matches tools such as `mediainfo`.
- Returns clear, consistent JSON errors for bad input.

> Handling of other MPEG versions/layers is out of scope; such frames are treated
> as invalid.

## Requirements

- **Node** ≥ 20 (a `.nvmrc` pins Node 24)
- **pnpm** 10 — `npm install -g pnpm`

## Setup

```bash
pnpm install
```

## Running the application

**Development** (API + UI together, with hot reload):

```bash
pnpm dev
```

- API: <http://localhost:4001>
- Web UI: <http://localhost:5173> (proxies `/file-upload` to the API)

**Production** (compiled):

```bash
pnpm build   # builds the server (dist/server) and the web client (dist/client)
pnpm start   # runs the compiled API
```

The API listens on `4001` by default. Override with environment variables:

```bash
PORT=8080 HOST=0.0.0.0 pnpm start
```

Health check: `GET /health` → `{ "status": "ok", ... }`.

## Testing the application

### Example request

With the server running (`pnpm dev` or `pnpm start`), upload an MP3 with `curl`:

```bash
curl -X POST http://localhost:4001/file-upload -F "file=@/path/to/song.mp3"
```

Response:

```json
{ "frameCount": 17502 }
```

Error responses use a consistent shape, for example:

```bash
# Not an MP3 (no valid frames found)
curl -X POST http://localhost:4001/file-upload -F "file=@notes.txt"
# → 422 { "error": "Unprocessable Entity", "message": "No MPEG-1 Layer III frames were found. Ensure the file is an MP3", "statusCode": 422 }

# No file provided
curl -X POST http://localhost:4001/file-upload
# → 400 { "error": "Bad Request", "message": "Expected a multipart form upload containing a 'file' field.", "statusCode": 400 }
```

You can also test through the UI at <http://localhost:5173> — drag in a file and
the frame count (and raw JSON response) is shown.

### Verifying the count is correct

Cross-check against [`mediainfo`](https://mediaarea.net/en/MediaInfo):

```bash
mediainfo --Output="Audio;%FrameCount%" song.mp3
```

The API's `frameCount` should match this value.

### Automated tests & checks

```bash
pnpm test          # run the test suite (Vitest)
pnpm lint          # ESLint
pnpm format:check  # Prettier
pnpm typecheck     # tsc --noEmit
```

The suite covers the parser (frame-header math, ID3v2 skipping, Xing/Info/VBRI
detection, and streaming across arbitrary chunk boundaries) and the HTTP
endpoint (success + error responses).

## API reference

| Method | Path           | Description                                                            |
| ------ | -------------- | ---------------------------------------------------------------------- |
| `POST` | `/file-upload` | Upload an MP3 (`multipart/form-data`, field `file`) → `{ frameCount }` |
| `GET`  | `/health`      | Liveness check                                                         |

**Error responses** share one shape:

```json
{ "error": "<reason phrase>", "message": "<detail>", "statusCode": <number> }
```

| Status | When                                          |
| ------ | --------------------------------------------- |
| `400`  | Request isn't multipart / no `file` field     |
| `413`  | File exceeds the size limit (200 MB)          |
| `422`  | File contains no MPEG-1 Layer III frames      |
| `500`  | Unexpected error (details logged, not leaked) |

## Project structure

```
framewise/
├─ src/
│  ├─ server/
│  │  ├─ index.ts        # boot: read env, listen, graceful shutdown
│  │  ├─ server.ts       # build/configure the Fastify instance
│  │  ├─ errors.ts       # HttpError + error catalogue + central handler
│  │  ├─ routes/
│  │  │  ├─ endpoints.ts  # /health and /file-upload
│  │  │  └─ tests/
│  │  └─ mp3/            # the parser (pure, framework-agnostic)
│  │     ├─ bits.ts       # read bit-fields out of bytes
│  │     ├─ frame.ts      # one frame header → its byte length
│  │     ├─ id3.ts        # measure a leading ID3v2 tag
│  │     ├─ vbr.ts        # detect Xing/Info/VBRI header frames
│  │     ├─ counter.ts    # streaming frame counter (state machine)
│  │     ├─ constants.ts  # lookup tables & fixed values
│  │     ├─ public.ts     # module's public surface
│  │     └─ tests/
│  ├─ client/            # React + Vite UI (optional)
│  └─ shared/            # request/response types shared by client & server
└─ scripts/debug-count.ts # count frames in a local file (handy for debugging)
```

## Approach & scope

- **Counting, not trusting metadata.** The frame count is derived by walking the
  actual frame headers, not by reading a value from the Xing header. This works
  for both constant- and variable-bitrate files and doesn't rely on a
  potentially-missing or incorrect metadata field.
- **Streaming.** The upload is piped straight into the counter; the whole file is
  never held in memory.
- **Validation lives on the server.** There is no client-side gate — the API is
  the source of truth for what is a valid MP3 and how large a file is allowed.

## Possible improvements (with more time)

- **Rate limiting** and request timeouts to protect the upload endpoint.
- **Authentication / authorization** if the endpoint were exposed publicly.
- **Route JSON schemas** for a declared, self-documenting response contract
  (and OpenAPI/Swagger docs generated from them).
- **Resync on corrupt streams** — currently, once counting, an invalid frame is
  treated as end-of-audio; a tolerant mode could scan forward to the next sync.
- Unifying the framework's default `404` body with the shared error shape.
