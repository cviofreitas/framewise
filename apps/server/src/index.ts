import { buildServer } from "./server.js";

const HOST = process.env.HOST ?? "0.0.0.0";
const PORT = Number(process.env.PORT ?? 3001);

const app = buildServer();

app
  .listen({ host: HOST, port: PORT })
  .then((address) => {
    app.log.info(`Framewise API listening at ${address}`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });

// Graceful shutdown
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    app.log.info(`Received ${signal}, closing server`);
    app.close().then(() => process.exit(0));
  });
}
