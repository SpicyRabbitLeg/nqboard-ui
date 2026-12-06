export default {
	factorIngest: {
		archiveMinutes: 'Archive historical minutes', archiveSymbol: 'Symbol or index code', archiveAsset: 'Asset type',
		archiveStock: 'Stock', archiveIndex: 'Exchange index', archiveInvalid: 'Choose a past trading date and enter a Shanghai or Shenzhen symbol',
		archiveResult: '{source} · {status} · {count} minute bars',
		archiveStatuses: { READY: 'Archive ready', PARTIAL: 'Partially archived', NO_VALID_BARS: 'No valid bars', BUSY: 'Collection in progress. Try again.' },
		tradeDate: 'Trading day', dates: 'Date range', source: 'Source', dataset: 'Dataset', status: 'Status',
		runId: 'Run ID', snapshotId: 'Snapshot', counts: 'Expected / received / suspended / missing',
		updated: 'Data as of', detail: 'Details', backfill: 'Submit backfill', reason: 'Reason for backfill',
		runSubmitted: 'Backfill submitted. Run ID {id}', requestError: 'Request failed. Please retry.',
		empty: 'No ingestion runs match the filters', batchDetail: 'Ingestion run', slice: 'Data slices',
		gaps: 'Gaps in the latest slices', key: 'Security or slice', issue: 'Reason',
		validation: 'Select a dataset and valid dates, and enter a reason.',
		datasets: {
			CLOSE: 'Full close ingestion', CALENDAR: 'Trading calendar', SECURITY: 'Securities', SUSPENSION: 'Suspensions',
			RISK_WARNING: 'Risk warnings', DAILY: 'Daily bars', DAILY_BASIC: 'Daily metrics', ADJ_FACTOR: 'Adjustment factors',
			STK_LIMIT: 'Price limits', SECTOR_MEMBER: 'SW industry membership', INDEX_DAILY: 'Benchmark', NEWS: 'Announcements', CORPORATE_ACTION: 'Dividends and bonus shares',
		},
		statuses: { QUEUED: 'Queued', COLLECTING: 'Collecting', WAITING_DATA: 'Awaiting data', READY: 'Ready', SKIPPED: 'Market closed', FAILED: 'Failed' },
		coverage: { COMPLETE: 'Complete', RECONSTRUCTED: 'Historically reconstructed', PARTIAL: 'Gaps detected' },
		issues: {
			PERMISSION_DENIED: 'Access denied by source', REQUIRED_DATA_INCOMPLETE: 'Required data incomplete',
			EXPECTED_SECURITY_MISSING: 'Expected security missing', UNKNOWN_RISK_STATUS: 'Historical risk status unknown',
			INVALID_DAILY_RECORD: 'Daily data validation failed', CALENDAR_NOT_READY: 'Trading calendar incomplete',
			TARGET_DATE_UNKNOWN: 'Next trading day unknown', ST_LIST_PERMISSION_DENIED_USING_NAME_HISTORY: 'Risk list unavailable. Reconstructed from name history.',
		},
	},
};
