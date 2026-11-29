import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";

export class HttpError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  const status = error.statusCode ?? 500;
  if (status < 500) return reply.code(status).send({ error: error.message });

  request.log.error(error);
  return reply.code(500).send({ error: "Internal server error." });
}
