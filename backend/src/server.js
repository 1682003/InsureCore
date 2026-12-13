import { app } from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.port, env.host, () => {
  console.log(
    JSON.stringify({
      level: "info",
      message: "InsureCore backend started",
      host: env.host,
      port: env.port,
      environment: env.nodeEnv,
      timestamp: new Date().toISOString()
    })
  );
});

function shutdown(signal) {
  console.log(`${signal} received. Starting graceful shutdown.`);

  server.close((error) => {
    if (error) {
      console.error("Graceful shutdown failed:", error);
      process.exitCode = 1;
      return;
    }

    console.log("HTTP server closed.");
  });

  setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));