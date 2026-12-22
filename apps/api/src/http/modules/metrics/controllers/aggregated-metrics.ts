import { FastifyReply, FastifyRequest } from "fastify";
import { GetChannelRankingUseCase, GetChannelSnapshotsUseCase, GetMetricsSeriesUseCase } from "@best-lap/core";
import { TypeormMetricsRepository } from "@best-lap/infra";
import {
  periodParamsSchema,
  rankingQuerySchema,
  seriesQuerySchema,
  snapshotsQuerySchema,
  splitIds,
} from "../utils/aggregated-metrics-schemas";

// Errors are handled by the global error handler (logged, answered with 500)

export async function listChannelSnapshots(request: FastifyRequest, reply: FastifyReply) {
  const { endDate, theme, provider_id } = snapshotsQuerySchema.parse(request.query);
  const snapshots = await new GetChannelSnapshotsUseCase(new TypeormMetricsRepository()).execute({
    endDate,
    theme,
    providerId: provider_id,
  });
  return reply.code(200).send({ snapshots });
}

export async function listMetricsSeries(request: FastifyRequest, reply: FastifyReply) {
  const { period } = periodParamsSchema.parse(request.params);
  const { group_by, ids, startDate, endDate } = seriesQuerySchema.parse(request.query);
  const metrics = await new GetMetricsSeriesUseCase(new TypeormMetricsRepository()).execute({
    groupBy: group_by,
    period,
    startDate,
    endDate,
    ids: splitIds(ids),
  });
  return reply.code(200).send({ metrics });
}

export async function getChannelRanking(request: FastifyRequest, reply: FastifyReply) {
  const { period } = periodParamsSchema.parse(request.params);
  const { startDate, endDate, provider_id } = rankingQuerySchema.parse(request.query);
  const ranking = await new GetChannelRankingUseCase(new TypeormMetricsRepository()).execute({
    period,
    startDate,
    endDate,
    providerId: provider_id,
  });
  return reply.code(200).send(ranking);
}
