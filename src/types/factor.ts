export interface FactorPage<T> {
	records: T[];
	total: number;
}

export interface FactorAgentReview {
	jobId: string;
	status: string;
	workflowRunId: string | null;
	returnedAt: string | null;
	finishedAt: string | null;
	deadline: string;
	errorCode: string | null;
	result: {
		decision?: string;
		reason?: string;
		summary?: string;
		invalidation?: string;
		claims?: string[];
		counterclaims?: string[];
		evidence_ids: string[];
		counter_evidence_ids: string[];
	} | null;
	references: {
		id: string;
		type: string;
		symbol?: string;
		data: Record<string, unknown> | number;
	}[] | null;
	deployment: { workflowVersion: string; promptVersion: string; modelId: string } | null;
}

export interface IntradayDay {
	targetDate: string;
	status: string;
	updatedAt: string | null;
	feeds: {
		announcementSource?: string;
		auctionSource?: string;
		stockMinutes?: string;
		benchmarkMinutes?: string;
		selectionRunId?: string;
	} | null;
}

export interface IntradayAnnouncement {
	id: string;
	title: string;
	url: string;
	eventAt?: string;
	availableAt: string;
}

export interface ScenarioPlan {
	strategyVersion: string;
	benchmarkCode: string;
	benchmarkClose?: number;
	validUntil: string;
	rank: number;
	selectionFactors: Record<string, string | number | boolean | null>;
	peers: { code: string; lastClose: number; turnoverYuan: number; sourceRecordId: string }[];
	minPeers: number;
	minCoverage: number;
	band: number;
	maxMinutes: number;
	graceSeconds: number;
}

export interface ScenarioEvidence {
	late?: boolean;
	generatedAt?: string;
	reason?: string;
	auctionStatus?: string;
	auctionSource?: string;
	auctionObservedAt?: string;
	announcementSource?: string;
	confirmedBy?: string;
	auction?: { vol?: number; price?: number; amount?: number; pre_close?: number };
	announcements?: IntradayAnnouncement[];
}

export interface ScenarioVersion {
	version: number;
	stage: string;
	status: string;
	cutoff: string;
	evidence: ScenarioEvidence;
	agent: FactorAgentReview | null;
}

export interface ScenarioCard {
	cardId: string;
	selectionRunId: string;
	snapshotId: string;
	selectionDate: string;
	targetDate: string;
	stockCode: string;
	stockName: string;
	sectorCode: string;
	status: string;
	activeVersion: number;
	plan: ScenarioPlan | null;
	versions: ScenarioVersion[];
	version: ScenarioVersion | null;
}

export interface RuleSignal {
	signalId: string;
	cardId: string;
	cardVersion: number;
	selectionDate: string;
	targetDate: string;
	stockCode: string;
	pattern: string;
	status: string;
	triggerMinute: string;
	receivedAt: string;
	referencePrice: number;
	evidence: (ScenarioEvidence & {
		pullbackMinute: string;
		pullbackLow: number;
		minutes: { minute: string; close: number | null; vwap: number | null; gap: boolean; barId: string | null }[];
		strength: {
			total: number; valid: number; positive: number; median: number; benchmark: number;
			peerReturns: Record<string, number>;
		};
	}) | null;
	invalidation: { reason: string; minute: string; visibleAt: string } | null;
	agent: FactorAgentReview | null;
}

export interface SignalChanges {
	items: { cursor: string; changeType: string; status: string; changedAt: string; signal: RuleSignal }[];
	nextCursor: string;
	hasMore: boolean;
}

export const factorDatasets = [
	'CLOSE', 'CALENDAR', 'SECURITY', 'SUSPENSION', 'RISK_WARNING', 'DAILY', 'DAILY_BASIC',
	'ADJ_FACTOR', 'STK_LIMIT', 'SECTOR_MEMBER', 'INDEX_DAILY', 'NEWS', 'CORPORATE_ACTION',
] as const;

export type FactorDataset = (typeof factorDatasets)[number];

export const factorIngestStatuses = ['QUEUED', 'COLLECTING', 'WAITING_DATA', 'READY', 'SKIPPED', 'FAILED'] as const;
export type FactorIngestStatus = (typeof factorIngestStatuses)[number];

export interface FactorIngestCounts {
	expectedCount: number;
	receivedCount: number;
	suspendedCount: number;
	gapCount: number;
}

export interface FactorIngestSlice extends FactorIngestCounts {
	id: string;
	tradeDate: string;
	dataset: FactorDataset;
	source: string;
	coverage: 'COMPLETE' | 'RECONSTRUCTED' | 'PARTIAL';
	availableAt: string | null;
	error: string | null;
}

export interface FactorIngestBatch extends FactorIngestCounts {
	id: string;
	dataset: FactorDataset;
	source: string;
	startDate: string;
	endDate: string;
	status: FactorIngestStatus;
	snapshotId: string | null;
	updatedAt: string | null;
	error: string | null;
	slices: FactorIngestSlice[];
}

export interface FactorIngestGap {
	id: string;
	tradeDate: string;
	dataset: FactorDataset;
	businessKey: string;
	reason: string;
}

export interface FactorBackfill {
	dataset: FactorDataset;
	startDate: string;
	endDate: string;
	reason: string;
	requestId: string;
}

export type ResearchStatus = 'PENDING' | 'RUNNING' | 'READY' | 'WAITING_DATA' | 'FAILED';

export interface FactorSelection {
	id: string;
	snapshotId: string;
	strategyVersion: string;
	tradeDate: string;
	targetDate: string;
	status: ResearchStatus;
	gateStatus: 'NORMAL' | 'TIGHT' | 'CLOSED' | 'UNKNOWN';
	selectedCount: number;
	reason: string | null;
	detail: {
		industryCoverage?: number;
		breadth?: number;
		downLimitRatio?: number;
		priorLeaderMedian?: number;
		poolSize?: number;
	};
}

export interface FactorRank {
	id: string;
	kind: 'SECTOR' | 'STOCK';
	objectCode: string;
	sectorCode: string | null;
	rankNo: number;
	selectionStatus: string;
	score: number | null;
	detail: Record<string, string | number | boolean | null>;
}

export const backtestGroups = ['CANDIDATE', 'NEAR_MISS', 'UNIVERSE_EQUAL', 'MINUTE_RULE', 'AGENT_REVIEW'] as const;
export type BacktestGroup = (typeof backtestGroups)[number];

export interface ResearchOptions {
	stockPool: string;
	strategyVersion: string;
	costModel: string;
	firstSnapshot: string | null;
	lastSnapshot: string | null;
	groups: BacktestGroup[];
}

export interface ReplayPolicy {
	participationRate: number;
	commissionRate: number;
	minimumCommission: number;
	slippageRate: number;
	validationStartDate?: string | null;
	outOfSampleStartDate?: string | null;
}

export interface BacktestPayload extends Partial<ReplayPolicy> {
	startDate: string;
	endDate: string;
	initialCash: number;
	requestId: string;
	strategyVersion?: string;
	cutoffAt?: string;
	groups: BacktestGroup[];
}

export interface BacktestMetrics {
	returnRate: number;
	maxDrawdown: number;
	fillRate: number | null;
	winRate: number | null;
	turnover?: number;
	benchmarkExcess?: number;
	openPositions?: number;
	realized?: number;
	cashDays?: number;
	fills?: number;
	attempts?: number;
	curve: { date: string; netValue: number; dataComplete: boolean; cash?: number; equity?: number; unpricedHoldings?: number }[];
}

export interface BacktestRun {
	id: string;
	strategyVersion: string;
	costModel: string;
	startDate: string;
	endDate: string;
	initialCash: number;
	groups: BacktestGroup[];
	status: ResearchStatus;
	progress: number;
	cutoffAt: string;
	error: string | null;
	report: null | {
		validDecisionDays: number;
		unavailableDecisionDays: number;
		cashDecisionDays: number;
		pairRate: number | null;
		candidateMinusNearMissGross?: number;
		candidateMinusUniverseGross?: number;
		unavailable: { date: string; reason: string }[];
		results: Partial<Record<BacktestGroup, { net: BacktestMetrics; gross: BacktestMetrics; available?: boolean }>>;
		historyMode?: string;
		frozenPolicy?: ReplayPolicy;
		benchmarkCurve?: { date: string; netValue: number }[];
		minuteCoverage?: {
			selected: number; ruleCovered: number; commonCovered: number; commonTriggered: number;
			items: { date: string; symbol: string; ruleStatus: string; agentStatus: string; ruleSignalId: string | null; agentLatencyMillis: number | null }[];
			ruleStatuses: Record<string, number>; agentStatuses: Record<string, number>;
			alertsByWeek: Record<string, number>;
			latency: { count: number; p50Millis?: number; p95Millis?: number; maxMillis?: number };
		};
		commonComparison?: { minute: BacktestMetrics; agent: BacktestMetrics; agentMinusMinute: number };
		sampleSplit?: { status?: string; validationStartDate?: string; outOfSampleStartDate?: string };
		breakdowns?: Partial<Record<BacktestGroup, Record<string, Record<string, {
			closed: number; pnl: number; capitalWeightedReturn: number;
		}>>>>;
	};
}

export interface BacktestFill {
	id: string;
	runGroup: BacktestGroup;
	stockCode: string;
	signalDate: string;
	tradeDate: string;
	side: string;
	reason: string | null;
	quantity: number | string;
	price: number | null;
	fee: number | null;
	snapshotId: string;
	barRecordId: string | null;
	adjustment?: number | null;
	trace?: {
		executionAt: string;
		source: string;
		sourceRecordId: string | null;
		requestedQuantity: number;
		cashAfter: number;
		plannedExit: string;
		ruleSignalId?: string | null;
		agentJobId?: string | null;
		workflowRunId?: string | null;
		decisionMinute?: string | null;
	} | null;
}
