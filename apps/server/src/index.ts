import "dotenv/config";
import fastifyCors from "@fastify/cors";
// import { fastifySchedule } from "@fastify/schedule";
import { createContext } from "@ithvir/api/context";
import { type AppRouter, appRouter } from "@ithvir/api/routers/index";
// import { TripService } from "@ithvir/api/services/trip.service";
import { auth } from "@ithvir/auth";
import {
  type FastifyTRPCPluginOptions,
  fastifyTRPCPlugin,
} from "@trpc/server/adapters/fastify";
import Fastify from "fastify";
// import { AsyncTask, SimpleIntervalJob } from "toad-scheduler";

const baseCorsConfig = {
  origin: process.env.CORS_ORIGIN || "",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  credentials: true,
  maxAge: 86400,
};

const fastify = Fastify({
  logger: true,
});

fastify.register(fastifyCors, baseCorsConfig);

fastify.route({
  method: ["GET", "POST"],
  url: "/api/auth/*",
  async handler(request, reply) {
    try {
      const url = new URL(request.url, `http://${request.headers.host}`);
      const headers = new Headers();
      Object.entries(request.headers).forEach(([key, value]) => {
        if (value) headers.append(key, value.toString());
      });
      const req = new Request(url.toString(), {
        method: request.method,
        headers,
        body: request.body ? JSON.stringify(request.body) : undefined,
      });
      const response = await auth.handler(req);
      reply.status(response.status);
      response.headers.forEach((value, key) => {
        reply.header(key, value);
      });
      reply.send(response.body ? await response.text() : null);
    } catch (error) {
      fastify.log.error({ err: error }, "Authentication Error:");
      reply.status(500).send({
        error: "Internal authentication error",
        code: "AUTH_FAILURE",
      });
    }
  },
});

fastify.register(fastifyTRPCPlugin, {
  prefix: "/trpc",
  trpcOptions: {
    router: appRouter,
    createContext,
    onError({ path, error }) {
      console.error(`Error in tRPC handler on path '${path}':`, error);
    },
  } satisfies FastifyTRPCPluginOptions<AppRouter>["trpcOptions"],
});

fastify.get("/", async () => {
  return "OK";
});

fastify.listen({ port: 3000, host: "0.0.0.0" }, (err) => {
  if (err) {
    fastify.log.error(err);
    process.exit(1);
  }
  console.log("Server running on port 3000");
});

// // ─── CRON Jobs ────────────────────────────────────────────────────────────────

// fastify.register(fastifySchedule);

// fastify.ready().then(() => {
//   const expiryTask = new AsyncTask(
//     "trip-expiry-check",
//     async () => {
//       const result = await TripService.runExpiryCheck();
//       if (result.archived.length > 0) {
//         fastify.log.info(
//           { archived: result.archived },
//           `[CRON] Archived ${result.archived.length} expired trip(s)`,
//         );
//       }
//     },
//     (err) => {
//       fastify.log.error({ err }, "[CRON] Trip expiry check failed");
//     },
//   );

//   const expiryJob = new SimpleIntervalJob(
//     { hours: 24, runImmediately: false },
//     expiryTask,
//     { id: "trip-expiry-check", preventOverrun: true },
//   );

//   fastify.scheduler.addSimpleIntervalJob(expiryJob);
//   fastify.log.info("[CRON] Trip expiry check scheduled (every 24h)");
// });
