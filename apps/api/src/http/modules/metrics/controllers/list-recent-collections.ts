import { FastifyReply, FastifyRequest } from "fastify";
import { TypeormMetricsRepository } from "@best-lap/infra";
import { GetRecentCollectionsUseCase } from "@best-lap/core";
import { recentCollectionsQuerySchema } from "../utils/recent-collections-schemas";

export async function listRecentCollections(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { hours, theme, provider_id, q, order, limit, offset, until } = recentCollectionsQuerySchema.parse(request.query);

    // A window can end earlier than now (stable pagination), never later
    const now = new Date()
    const end = until && until < now ? until : now

    const useCase = new GetRecentCollectionsUseCase(new TypeormMetricsRepository())
    const result = await useCase.execute({ hours, theme, providerId: provider_id, search: q, order, limit, offset, now: end })

    return reply.code(200).send(result)
  } catch (error) {
    request.log.error(error, 'Failed to list recent collections');

    return reply.code(500).send({ error: 'Internal Server Error.' })
  }
}
