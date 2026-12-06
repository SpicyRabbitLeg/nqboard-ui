import request from '/@/utils/request';
import type { FactorPage, IntradayDay, RuleSignal, ScenarioCard, SignalChanges } from '/@/types/factor';

export function fetchCards(params: Record<string, unknown>): Promise<{ data: FactorPage<ScenarioCard> }> {
	return request({ url: '/factor/cards/page', method: 'get', params });
}

export function fetchCard(id: string, version?: number): Promise<{ data: ScenarioCard }> {
	return request({ url: `/factor/cards/${encodeURIComponent(id)}`, method: 'get', params: { version } });
}

export function fetchIntradayStatus(targetDate: string): Promise<{ data: IntradayDay }> {
	return request({ url: '/factor/cards/status', method: 'get', params: { targetDate } });
}

export function fetchSignals(params: Record<string, unknown>): Promise<{ data: FactorPage<RuleSignal> }> {
	return request({ url: '/factor/signals/page', method: 'get', params });
}

export function fetchSignal(id: string): Promise<{ data: RuleSignal }> {
	return request({ url: `/factor/signals/${encodeURIComponent(id)}`, method: 'get' });
}

export function fetchSignalChanges(afterCursor: string, limit = 50): Promise<{ data: SignalChanges }> {
	return request({ url: '/factor/signals/changes', method: 'get', params: { afterCursor, limit } });
}
