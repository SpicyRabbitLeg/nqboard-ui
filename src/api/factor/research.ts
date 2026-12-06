import request from '/@/utils/request';
import type { BacktestFill, BacktestPayload, BacktestRun, FactorPage, FactorRank, FactorSelection, ResearchOptions } from '/@/types/factor';

export function fetchSelections(params: Record<string, unknown>): Promise<{ data: FactorPage<FactorSelection> }> {
	return request({ url: '/factor/selection/page', method: 'get', params });
}

export function fetchSelection(id: string): Promise<{ data: FactorSelection }> {
	return request({ url: `/factor/selection/${encodeURIComponent(id)}`, method: 'get' });
}

export function fetchRanking(id: string, params: Record<string, unknown>): Promise<{ data: FactorPage<FactorRank> }> {
	return request({ url: `/factor/selection/${encodeURIComponent(id)}/ranking`, method: 'get', params });
}

export function fetchBacktestOptions(): Promise<{ data: ResearchOptions }> {
	return request({ url: '/factor/backtests/options', method: 'get' });
}

export function fetchBacktests(params: Record<string, unknown>): Promise<{ data: FactorPage<BacktestRun> }> {
	return request({ url: '/factor/backtests/page', method: 'get', params });
}

export function fetchBacktest(id: string): Promise<{ data: BacktestRun }> {
	return request({ url: `/factor/backtests/${encodeURIComponent(id)}`, method: 'get' });
}

export function fetchBacktestFills(id: string, params: Record<string, unknown>): Promise<{ data: FactorPage<BacktestFill> }> {
	return request({ url: `/factor/backtests/${encodeURIComponent(id)}/fills/page`, method: 'get', params });
}

export function submitBacktest(data: BacktestPayload): Promise<{ data: { runId: string } }> {
	return request({ url: '/factor/backtests', method: 'post', data });
}
