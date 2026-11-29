import Fastify from "fastify";
import { validatorCompiler } from "fastify-type-provider-zod";
import { predictionRoutes } from "./routes/prediction.routes.ts";
import { env } from "./utils/env.ts";
import { errorHandler } from "./utils/errors.ts";

const app = Fastify({ logger: { level: env.LOG_LEVEL } });

app.setValidatorCompiler(validatorCompiler);
app.setErrorHandler(errorHandler);
app.setNotFoundHandler((request, reply) => {
  reply.code(404).send({ error: `${request.method} ${request.url} doesn't exist.` });
});
app.register(predictionRoutes);

await app.listen({ port: env.PORT, host: env.HOST });
