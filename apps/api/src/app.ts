import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";
import type { JournalSource } from "./journals.ts";
import { usersRoutes } from "./routes/users.ts";

export interface AppOptions extends FastifyServerOptions {
  /** Journal data; without one, data routes answer 503. */
  source?: JournalSource | undefined;
  /** Base URL of userpic images. */
  userpicRoot?: string | undefined;
  /** Longest a request may take before it gets a 503; default 5 seconds. */
  handlerTimeoutMs?: number | undefined;
}

/**
 * Builds the API without listening, so tests can drive it with inject().
 * Routes follow Dreamwidth's OpenAPI spec where one exists, so clients
 * written for either site work against both.
 */
export function buildApp(options: AppOptions = {}): FastifyInstance {
  const { source, userpicRoot, handlerTimeoutMs = 5_000, ...fastifyOptions } = options;
  const app = Fastify(fastifyOptions);

  // No request may hang, whatever a database does: answer 503 once the
  // time is up. The Perl page falls back to its own code on any error, so
  // a quick failure costs nothing there, where a hang holds its request.
  const timers = new WeakMap<object, NodeJS.Timeout>();
  app.addHook("onRequest", async (req, reply) => {
    timers.set(
      req,
      setTimeout(() => {
        if (!reply.sent) {
          req.log.warn({ url: req.url }, "request timed out");
          void reply.code(503).send({ success: 0, error: "Timed out." });
        }
      }, handlerTimeoutMs),
    );
  });
  app.addHook("onResponse", async (req) => {
    clearTimeout(timers.get(req));
  });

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
