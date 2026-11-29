import Fastify from "fastify";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import { predictionRoutes } from "./routes/prediction.routes.ts";
import { env } from "./utils/env.ts";
import { errorHandler } from "./utils/errors.ts";

export const app = Fastify({ logger: { level: env.LOG_LEVEL } });

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);
app.setErrorHandler(errorHandler);
app.setNotFoundHandler((request, reply) => {
  reply.code(404).send({ error: `${request.method} ${request.url} doesn't exist.` });
});
app.register(predictionRoutes);

if (import.meta.main) {
  await app.listen({ port: env.PORT, host: env.HOST });
}
