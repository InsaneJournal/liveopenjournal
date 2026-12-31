import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";
import type { JournalSource } from "./journals.ts";
import { usersRoutes } from "./routes/users.ts";

export interface AppOptions extends FastifyServerOptions {
  /** Journal data; without one, data routes answer 503. */
  source?: JournalSource | undefined;
  /** Base URL of userpic images. */
  userpicRoot?: string | undefined;
}

/**
 * Builds the API without listening, so tests can drive it with inject().
 * Routes follow Dreamwidth's OpenAPI spec where one exists, so clients
 * written for either site work against both.
 */
export function buildApp(options: AppOptions = {}): FastifyInstance {
  const { source, userpicRoot, ...fastifyOptions } = options;
  const app = Fastify(fastifyOptions);

  // Load balancer and container health check. Must not touch the
  // database, so a slow database can't get healthy tasks replaced.
  app.get("/health", async () => ({ status: "ok" }));

  // API answers are for programs; keep them out of search results.
  app.addHook("onSend", async (_req, reply) => {
    reply.header("X-Robots-Tag", "noindex");
  });

  void app.register(usersRoutes, { source, userpicRoot: (userpicRoot ?? "/userpic").replace(/\/$/, "") });

  return app;
}
