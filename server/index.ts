import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { render } from "../src/entry-server";
import { createRequestHandler } from "./app";
import { loadServerConfig } from "./config";
import { GitHubProjectCatalog } from "./github/service";
import { logger } from "./logger";

async function startServer(): Promise<void> {
  const config = loadServerConfig();
  const projectCatalog = new GitHubProjectCatalog(config.github);
  const template = await readFile(join(config.clientDirectory, "index.html"), "utf8");
  const server = createServer(
    createRequestHandler({
      config,
      template,
      renderPage: render,
      projectCatalog,
      logger,
    }),
  );

  server.on("clientError", (_error, socket) => {
    socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
  });

  const stop = (): void => {
    server.close((error) => {
      if (error) {
        logger.error("server_stop_failed", { errorType: error.name });
        process.exitCode = 1;
      }
    });
  };

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  server.listen(config.port, config.host, () => {
    logger.info("server_started", { status: 200 });
  });
}

startServer().catch((error: unknown) => {
  logger.error("server_start_failed", {
    errorType: error instanceof Error ? error.name : "UnknownError",
  });
  process.exitCode = 1;
});
