import request from '/@/utils/request';
import type { FactorBackfill, FactorIngestBatch, FactorIngestGap, FactorPage } from '/@/types/factor';

export function fetchIngestPage(query: Record<string, unknown>): Promise<{ data: FactorPage<FactorIngestBatch> }> {
	return request({ url: '/factor/ingest/page', method: 'get', params: query });
}

export function fetchIngestDetail(id: string): Promise<{ data: FactorIngestBatch }> {
	return request({ url: `/factor/ingest/${encodeURIComponent(id)}`, method: 'get' });
}

export function fetchIngestGaps(id: string, current: number, size: number): Promise<{ data: FactorPage<FactorIngestGap> }> {
	return request({ url: `/factor/ingest/${encodeURIComponent(id)}/gaps/page`, method: 'get', params: { current, size } });
}

export function submitIngestBackfill(data: FactorBackfill): Promise<{ data: { runId: string } }> {
	return request({ url: '/factor/ingest/backfill', method: 'post', data });
}

export function archiveReplayMinutes(data: { tradeDate: string; stockCode: string; asset: 'STOCK' | 'INDEX' }): Promise<{
	data: { source: string; received: number; status: string };
}> {
	return request({ url: '/factor/ingest/replay-minutes', method: 'post', data });
}
