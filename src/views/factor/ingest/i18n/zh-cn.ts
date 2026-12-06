export default {
	factorIngest: {
		archiveMinutes: '归档历史分钟', archiveSymbol: '证券或指数代码', archiveAsset: '资产类型',
		archiveStock: '股票', archiveIndex: '交易所指数', archiveInvalid: '请选择历史交易日并输入沪深证券代码',
		archiveResult: '{source} · {status} · {count} 根分钟',
		archiveStatuses: { READY: '归档就绪', PARTIAL: '部分归档', NO_VALID_BARS: '没有有效分钟', BUSY: '该日采集中，请重试' },
		tradeDate: '交易日', dates: '日期范围', source: '来源', dataset: '数据集', status: '状态',
		runId: '运行号', snapshotId: '快照', counts: '应到 / 实到 / 停牌核销 / 缺口',
		updated: '数据截至时间', detail: '详情', backfill: '提交补采', reason: '补采原因',
		runSubmitted: '已提交，运行号 {id}', requestError: '请求失败，请重试', empty: '暂无符合条件的采集批次',
		batchDetail: '采集批次', slice: '采集分片', gaps: '最新分片缺口', key: '证券或分片', issue: '原因',
		validation: '请选择数据集、有效日期范围并填写补采原因',
		datasets: {
			CLOSE: '收盘全量', CALENDAR: '交易日历', SECURITY: '证券状态', SUSPENSION: '停复牌',
			RISK_WARNING: '风险警示', DAILY: '日线', DAILY_BASIC: '每日指标', ADJ_FACTOR: '复权因子',
			STK_LIMIT: '涨跌停价', SECTOR_MEMBER: '申万行业成分', INDEX_DAILY: '基准指数', NEWS: '公告', CORPORATE_ACTION: '分红送股',
		},
		statuses: { QUEUED: '待采集', COLLECTING: '采集中', WAITING_DATA: '待补采', READY: '已就绪', SKIPPED: '休市跳过', FAILED: '失败' },
		coverage: { COMPLETE: '完整', RECONSTRUCTED: '历史重建', PARTIAL: '有缺口' },
		issues: {
			PERMISSION_DENIED: '数据源拒绝访问', REQUIRED_DATA_INCOMPLETE: '必需数据未齐',
			EXPECTED_SECURITY_MISSING: '应到证券缺失', UNKNOWN_RISK_STATUS: '历史风险状态无法确认',
			INVALID_DAILY_RECORD: '日线口径校验失败', CALENDAR_NOT_READY: '交易日历待补齐',
			TARGET_DATE_UNKNOWN: '下一个交易日未确认', ST_LIST_PERMISSION_DENIED_USING_NAME_HISTORY: '风险警示接口权限不足，已按名称历史重建',
		},
	},
};
