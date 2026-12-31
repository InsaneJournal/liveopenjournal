import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";

/**
 * Builds the API without listening, so tests can drive it with inject().
 * Routes follow Dreamwidth's OpenAPI spec where one exists, so clients
 * written for either site work against both.
 */
export function buildApp(options: FastifyServerOptions = {}): FastifyInstance {
  const app = Fastify(options);

  // Load balancer and container health check. Must not touch the
  // database, so a slow database can't get healthy tasks replaced.
  app.get("/health", async () => ({ status: "ok" }));

  return app;
}
