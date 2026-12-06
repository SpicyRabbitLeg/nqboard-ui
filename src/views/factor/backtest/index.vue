<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<el-form v-auth="'factor_backtest_run'" inline :model="form" @submit.prevent="submit">
				<el-form-item :label="t('factorResearch.interval')" required>
					<el-date-picker v-model="form.dates" type="daterange" value-format="YYYY-MM-DD" />
				</el-form-item>
				<el-form-item :label="t('factorResearch.cash')" required>
					<el-input-number v-model="form.initialCash" :min="1000" :max="1000000000" :precision="2" :step="10000" />
				</el-form-item>
				<el-form-item :label="t('factorResearch.groups')" required>
					<el-select v-model="form.groups" multiple collapse-tags :style="{ width: '220px' }">
						<el-option v-for="group in (options?.groups || backtestGroups)" :key="group" :label="groupLabel(group)" :value="group" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-button type="primary" native-type="submit" :loading="submitting">{{ t('factorResearch.submit') }}</el-button>
				</el-form-item>
			</el-form>
			<el-collapse v-auth="'factor_backtest_run'">
				<el-collapse-item :title="t('factorReplay.parameters')">
					<el-form inline>
						<el-form-item :label="t('factorReplay.participation')"><el-input-number v-model="form.policy.participationRate" :min="0.001" :max="0.3" :step="0.01" :precision="5" /></el-form-item>
						<el-form-item :label="t('factorReplay.commission')"><el-input-number v-model="form.policy.commissionRate" :min="0" :max="0.01" :step="0.00005" :precision="6" /></el-form-item>
						<el-form-item :label="t('factorReplay.minimum')"><el-input-number v-model="form.policy.minimumCommission" :min="0" :max="100" :precision="2" /></el-form-item>
						<el-form-item :label="t('factorReplay.slippage')"><el-input-number v-model="form.policy.slippageRate" :min="0" :max="0.05" :step="0.0001" :precision="6" /></el-form-item>
						<el-form-item :label="t('factorReplay.validation')"><el-date-picker v-model="form.policy.validationStartDate" type="date" value-format="YYYY-MM-DD" /></el-form-item>
						<el-form-item :label="t('factorReplay.outOfSample')"><el-date-picker v-model="form.policy.outOfSampleStartDate" type="date" value-format="YYYY-MM-DD" /></el-form-item>
						<el-form-item :label="t('factorResearch.cutoff')"><el-input v-model.trim="form.cutoffAt" clearable placeholder="2026-12-04T21:30:00+08:00" /></el-form-item>
					</el-form>
				</el-collapse-item>
			</el-collapse>
			<el-descriptions v-if="options" :column="3" class="section">
				<el-descriptions-item :label="t('factorResearch.range')">{{ options.firstSnapshot ?? '—' }} – {{ options.lastSnapshot ?? '—' }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorResearch.version')">{{ options.strategyVersion }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorResearch.cost')">{{ options.costModel }}</el-descriptions-item>
			</el-descriptions>
			<el-table v-loading="state.loading" :data="state.dataList" border row-key="id">
				<el-table-column prop="id" :label="t('factorResearch.runId')" width="95" />
				<el-table-column :label="t('factorResearch.interval')" min-width="220">
					<template #default="{ row }">{{ row.startDate }} – {{ row.endDate }}</template>
				</el-table-column>
				<el-table-column prop="strategyVersion" :label="t('factorResearch.version')" min-width="160" />
				<el-table-column :label="t('factorResearch.status')" width="115">
					<template #default="{ row }"><el-tag>{{ label(row.status) }}</el-tag></template>
				</el-table-column>
				<el-table-column :label="t('common.action')" width="100">
					<template #default="{ row }"><el-button link type="primary" @click="openRun(row.id)">{{ t('factorResearch.details') }}</el-button></template>
				</el-table-column>
			</el-table>
			<pagination v-bind="state.pagination" @size-change="sizeChangeHandle" @current-change="currentChangeHandle" />

			<section v-if="run" class="section">
				<el-descriptions :column="3" border>
					<el-descriptions-item :label="t('factorResearch.runId')">{{ run.id }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorResearch.status')">{{ label(run.status) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorResearch.cutoff')">{{ run.cutoffAt }}</el-descriptions-item>
					<template v-if="run.report">
						<el-descriptions-item :label="t('factorResearch.valid')">{{ run.report.validDecisionDays }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorResearch.missing')">{{ run.report.unavailableDecisionDays }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorResearch.cashDays')">{{ run.report.cashDecisionDays }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorResearch.pairRate')">{{ percentage(run.report.pairRate) }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorResearch.nearMissExcess')">{{ percentage(run.report.candidateMinusNearMissGross) }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorResearch.universeExcess')">{{ percentage(run.report.candidateMinusUniverseGross) }}</el-descriptions-item>
					</template>
				</el-descriptions>
				<el-progress v-if="run.status === 'PENDING' || run.status === 'RUNNING'" :percentage="run.progress" class="section" />
				<el-button v-if="run.status === 'READY' && run.report?.frozenPolicy" v-auth="'factor_backtest_run'" class="section"
					@click="copyFrozen">{{ t('factorReplay.reuse') }}</el-button>
				<el-alert v-if="run.error" :title="reason(run.error)" type="warning" class="section" :closable="false" />
				<template v-if="run.report">
					<template v-if="metrics.length">
							<el-alert :title="t(run.report.frozenPolicy ? 'factorReplay.replayNote' : 'factorResearch.modelNote')" type="info" class="section" :closable="false" />
						<el-table :data="metrics" border class="section">
							<el-table-column :label="t('factorResearch.groups')" min-width="170">
								<template #default="{ row }">{{ groupLabel(row.group) }}</template>
							</el-table-column>
							<el-table-column :label="t('factorResearch.netReturn')"><template #default="{ row }">{{ row.available === false ? t('factorReplay.noCoverage') : percentage(row.net.returnRate) }}</template></el-table-column>
							<el-table-column :label="t('factorResearch.grossReturn')"><template #default="{ row }">{{ metric(row, row.gross.returnRate) }}</template></el-table-column>
							<el-table-column :label="t('factorReplay.benchmarkExcess')"><template #default="{ row }">{{ metric(row, row.net.benchmarkExcess) }}</template></el-table-column>
							<el-table-column :label="t('factorResearch.drawdown')"><template #default="{ row }">{{ metric(row, row.net.maxDrawdown) }}</template></el-table-column>
							<el-table-column :label="t('factorResearch.fillRate')"><template #default="{ row }">{{ metric(row, row.net.fillRate) }}</template></el-table-column>
							<el-table-column :label="t('factorResearch.winRate')"><template #default="{ row }">{{ metric(row, row.net.winRate) }}</template></el-table-column>
							<el-table-column :label="t('factorReplay.turnover')"><template #default="{ row }">{{ row.available === false ? '—' : (row.net.turnover ?? '—') }}</template></el-table-column>
							<el-table-column :label="t('factorReplay.holdings')"><template #default="{ row }">{{ row.available === false ? '—' : (row.net.openPositions ?? '—') }}</template></el-table-column>
						</el-table>
						<el-radio-group v-if="run.report.frozenPolicy" v-model="curveView" class="section">
							<el-radio-button value="netValue">{{ t('factorResearch.netValue') }}</el-radio-button>
							<el-radio-button value="cash">{{ t('factorResearch.cash') }}</el-radio-button>
						</el-radio-group>
						<VChart :option="chartOptions" autoresize class="curve" />
					</template>
					<el-collapse v-if="run.report.minuteCoverage" class="section">
						<el-collapse-item :title="t('factorReplay.coverage')">
							<el-descriptions :column="3" border>
								<el-descriptions-item :label="t('factorReplay.ruleCovered')">{{ run.report.minuteCoverage.ruleCovered }} / {{ run.report.minuteCoverage.selected }}</el-descriptions-item>
								<el-descriptions-item :label="t('factorReplay.commonCovered')">{{ run.report.minuteCoverage.commonCovered }} / {{ run.report.minuteCoverage.selected }}</el-descriptions-item>
								<el-descriptions-item :label="t('factorReplay.commonTriggered')">{{ run.report.minuteCoverage.commonTriggered }}</el-descriptions-item>
								<el-descriptions-item :label="t('factorReplay.commonExcess')">{{ percentage(run.report.commonComparison?.agentMinusMinute) }}</el-descriptions-item>
								<el-descriptions-item :label="t('factorReplay.latency')">{{ run.report.minuteCoverage.latency.p95Millis ?? '—' }}</el-descriptions-item>
							</el-descriptions>
							<el-table :data="coverageRows" max-height="320" size="small" border class="section">
								<el-table-column prop="date" :label="t('factorResearch.target')" width="115" />
								<el-table-column prop="symbol" :label="t('factorResearch.code')" width="105" />
								<el-table-column :label="t('factorReplay.ruleState')" min-width="160"><template #default="{ row }">{{ reason(row.ruleStatus) }}</template></el-table-column>
								<el-table-column :label="t('factorReplay.agentState')" min-width="165"><template #default="{ row }">{{ reason(row.agentStatus) }}</template></el-table-column>
								<el-table-column :label="t('factorResearch.details')" min-width="95">
									<template #default="{ row }"><router-link v-if="row.ruleSignalId" v-auth="'factor_signal_view'"
										:to="{ path: '/factor/signals/index', query: { signalId: row.ruleSignalId, targetDate: row.date, stockCode: row.symbol } }">#{{ row.ruleSignalId }}</router-link></template>
								</el-table-column>
							</el-table>
							<el-pagination v-model:current-page="coveragePage" :total="run.report.minuteCoverage.items.length"
								:page-size="20" layout="prev, pager, next" />
						</el-collapse-item>
						<el-collapse-item v-if="run.report.sampleSplit" :title="t('factorReplay.sampleReport')">
							<el-descriptions :column="2" border>
								<el-descriptions-item :label="t('factorReplay.validation')">{{ run.report.sampleSplit.validationStartDate ?? '—' }}</el-descriptions-item>
								<el-descriptions-item :label="t('factorReplay.outOfSample')">{{ run.report.sampleSplit.outOfSampleStartDate ?? '—' }}</el-descriptions-item>
							</el-descriptions>
							<el-select v-model="breakdownGroup" class="section" :placeholder="t('factorResearch.groups')">
								<el-option v-for="item in metrics.filter(item => item.available !== false)" :key="item.group"
									:label="groupLabel(item.group)" :value="item.group" />
							</el-select>
							<el-select v-model="dimension" class="section dimension">
								<el-option v-for="key in ['bySample', 'byRank', 'bySector', 'byQuarter', 'byGate']" :key="key"
									:label="t('factorReplay.' + key)" :value="key" />
							</el-select>
							<el-table :data="breakdownRows" border size="small" class="section">
								<el-table-column :label="t('factorReplay.bucket')"><template #default="{ row }">{{ te('factorReplay.' + row.key) ? t('factorReplay.' + row.key) : row.key }}</template></el-table-column>
								<el-table-column prop="closed" :label="t('factorReplay.closed')" />
								<el-table-column prop="pnl" :label="t('factorReplay.pnl')" />
								<el-table-column :label="t('factorReplay.capitalWeightedReturn')"><template #default="{ row }">{{ percentage(row.capitalWeightedReturn) }}</template></el-table-column>
							</el-table>
						</el-collapse-item>
					</el-collapse>
					<el-table v-if="run.report.unavailable.length" :data="run.report.unavailable" max-height="260" border class="section">
						<el-table-column prop="date" :label="t('factorResearch.missing')" width="160" />
						<el-table-column :label="t('factorResearch.reason')"><template #default="{ row }">{{ reason(row.reason) }}</template></el-table-column>
					</el-table>
					<h3 class="section">{{ t('factorResearch.fills') }}</h3>
					<el-select v-model="fillGroup" clearable :placeholder="t('factorResearch.all')" :style="{ width: '200px' }">
						<el-option v-for="group in run.groups" :key="group" :label="groupLabel(group)" :value="group" />
					</el-select>
					<el-input v-model.trim="draftStock" clearable class="dimension" style="width: 150px"
						:placeholder="t('factorResearch.code')" @change="fillStock = draftStock" />
					<el-table :data="fills" row-key="id" border class="section" max-height="390">
						<el-table-column prop="signalDate" :label="t('factorResearch.decision')" width="120" />
						<el-table-column prop="tradeDate" :label="t('factorResearch.date')" width="115" />
						<el-table-column prop="stockCode" :label="t('factorResearch.code')" width="120" />
						<el-table-column :label="t('factorResearch.groups')" min-width="140"><template #default="{ row }">{{ groupLabel(row.runGroup) }}</template></el-table-column>
						<el-table-column :label="t('factorResearch.side')" width="80"><template #default="{ row }">{{ label(row.side) }}</template></el-table-column>
						<el-table-column prop="quantity" :label="t('factorResearch.quantity')" width="90" />
						<el-table-column prop="price" :label="t('factorResearch.price')" width="90" />
						<el-table-column prop="fee" :label="t('factorResearch.fee')" width="90" />
						<el-table-column :label="t('factorResearch.reason')" min-width="150"><template #default="{ row }">{{ reason(row.reason) }}</template></el-table-column>
						<el-table-column prop="snapshotId" :label="t('factorResearch.snapshot')" width="90" />
						<el-table-column :label="t('factorReplay.execution')" min-width="180">
							<template #default="{ row }">
								<el-button v-if="row.trace" link type="primary" @click="trace = row">{{ row.trace.executionAt }}</el-button>
							</template>
						</el-table-column>
					</el-table>
					<el-pagination v-model:current-page="fillPage" :total="fillTotal" :page-size="20" layout="prev, pager, next" @current-change="loadFills" />
				</template>
			</section>
		</div>
		<el-dialog :model-value="Boolean(trace)" :title="t('factorReplay.execution')" width="min(700px, 95vw)" @close="trace = null">
			<el-descriptions v-if="trace?.trace" :column="2" border>
				<el-descriptions-item :label="t('factorReplay.execution')">{{ trace.trace.executionAt }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorResearch.source')">{{ reason(trace.trace.source) }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorResearch.snapshot')">{{ trace.snapshotId }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorReplay.sourceRecord')">{{ trace.trace.sourceRecordId ?? '—' }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorReplay.requested')">{{ trace.trace.requestedQuantity }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorResearch.quantity')">{{ trace.quantity }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorReplay.cashAfter')">{{ trace.trace.cashAfter }}</el-descriptions-item>
				<el-descriptions-item :label="t('factorReplay.actionValue')">{{ trace.adjustment ?? '—' }}</el-descriptions-item>
				<el-descriptions-item v-if="trace.trace.ruleSignalId" :label="t('factorReplay.ruleState')">
					<router-link v-auth="'factor_signal_view'" :to="{ path: '/factor/signals/index', query: { signalId: trace.trace.ruleSignalId } }">
						#{{ trace.trace.ruleSignalId }}
					</router-link>
				</el-descriptions-item>
				<el-descriptions-item v-if="trace.trace.agentJobId" :label="t('factorReplay.agentState')">{{ trace.trace.agentJobId }} · {{ trace.trace.workflowRunId }}</el-descriptions-item>
			</el-descriptions>
		</el-dialog>
	</div>
</template>

<script setup lang="ts" name="factorBacktest">
import { computed, onBeforeUnmount, onDeactivated, onActivated, onMounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { use } from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import { fetchBacktest, fetchBacktestFills, fetchBacktestOptions, fetchBacktests, submitBacktest } from '/@/api/factor/research';
import { useMessage } from '/@/hooks/message';
import { useTable } from '/@/hooks/table';
import type { BasicTableProps } from '/@/hooks/table';
import { backtestGroups } from '/@/types/factor';
import type { BacktestFill, BacktestGroup, BacktestRun, ReplayPolicy, ResearchOptions } from '/@/types/factor';

use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent]);

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();
const messages = useMessage();
const label = (value: string) => te('factorResearch.states.' + value) ? t('factorResearch.states.' + value) : reason(value);
const groupLabel = (value: string) => t('factorResearch.groupNames.' + value);
const reason = (value: string | null) => !value ? '—' : te('factorReplay.reasons.' + value) ? t('factorReplay.reasons.' + value)
	: te('factorResearch.reasons.' + value) ? t('factorResearch.reasons.' + value) : value;
const percentage = (value?: number | null) => value == null ? '—' : (value * 100).toFixed(2) + '%';
const metric = (row: { available?: boolean }, value?: number | null) => row.available === false ? '—' : percentage(value);
const errorText = (error: unknown) => (error as { msg?: string } | null)?.msg || t('factorResearch.requestError');

const form = reactive<{ dates: [string, string] | null; initialCash: number; groups: BacktestGroup[]; policy: ReplayPolicy; cutoffAt: string }>({
	dates: null, initialCash: 1000000, groups: [...backtestGroups], cutoffAt: '',
	policy: { participationRate: 0.1, commissionRate: 0.00025, minimumCommission: 5, slippageRate: 0.0005 },
});
const state = reactive<BasicTableProps>({
	pageList: (query) => fetchBacktests(query).catch((error) => Promise.reject({ msg: errorText(error) })),
});
const { getDataList, sizeChangeHandle, currentChangeHandle } = useTable(state);
const options = ref<ResearchOptions | null>(null);
const run = ref<BacktestRun | null>(null);
const runId = computed(() => typeof route.query.runId === 'string' ? route.query.runId : '');
const fills = ref<BacktestFill[]>([]);
const fillGroup = ref('');
const draftStock = ref('');
const fillStock = ref('');
const fillPage = ref(1);
const fillTotal = ref(0);
const submitting = ref(false);
const curveView = ref<'netValue' | 'cash'>('netValue');
const coveragePage = ref(1);
const trace = ref<BacktestFill | null>(null);
const breakdownGroup = ref<BacktestGroup>('CANDIDATE');
const dimension = ref('bySample');
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
let fillsGeneration = 0;

const metrics = computed(() => backtestGroups.flatMap((group) => {
	const item = run.value?.report?.results[group];
	return item ? [{ group, ...item }] : [];
}));
const coverageRows = computed(() => (run.value?.report?.minuteCoverage?.items ?? [])
	.slice((coveragePage.value - 1) * 20, coveragePage.value * 20));
const breakdownRows = computed(() => Object.entries(run.value?.report?.breakdowns?.[breakdownGroup.value]?.[dimension.value] || {})
	.map(([key, value]) => ({ key, ...value })));
const chartOptions = computed<EChartsCoreOption>(() => {
	const days = metrics.value[0]?.net.curve.map((point) => point.date) || [];
	const benchmark = new Map(run.value?.report?.benchmarkCurve?.map(point => [point.date, point.netValue]));
	const curves = metrics.value.filter(item => item.available !== false).map((item) => ({
		name: groupLabel(item.group), type: 'line', showSymbol: false,
		data: item.net.curve.map((point) => point.dataComplete ? point[curveView.value] ?? null : null),
	}));
	if (curveView.value === 'netValue' && benchmark.size)
		curves.push({ name: t('factorResearch.benchmarkLabel'), type: 'line', showSymbol: false,
			data: days.map(day => benchmark.get(day) ?? null) });
	return {
		color: ['#165D9E', '#168162', '#B16A19', '#8453AF', '#BC3C57', '#697580'],
		grid: { top: 44, left: 54, right: 26, bottom: 28 },
		legend: { top: 3 },
		tooltip: { trigger: 'axis' },
		xAxis: { type: 'category', boundaryGap: false, data: days },
		yAxis: { type: 'value', scale: true, name: t(curveView.value === 'cash' ? 'factorResearch.cash' : 'factorResearch.netValue') },
		series: curves,
	};
});

function openRun(id: string) {
	void router.replace({ query: { ...route.query, runId: id } });
}

function stop() {
	generation++;
	fillsGeneration++;
	clearTimeout(timer);
}

async function loadRun() {
	stop();
	const id = runId.value;
	const current = generation;
	if (!id) { run.value = null; return; }
	try {
		const { data } = await fetchBacktest(id);
		if (current !== generation) return;
		run.value = data;
		if (data.status === 'PENDING' || data.status === 'RUNNING') {
			timer = setTimeout(loadRun, 4500);
		} else {
			void loadFills();
			getDataList(false);
		}
	} catch (error) {
		if (current === generation) messages.error(errorText(error));
	}
}

async function loadFills() {
	const id = runId.value;
	if (!id || run.value?.status !== 'READY') return;
	const current = ++fillsGeneration;
	try {
		const { data } = await fetchBacktestFills(id, { current: fillPage.value, size: 20,
			group: fillGroup.value || undefined, stockCode: fillStock.value || undefined });
		if (current !== fillsGeneration) return;
		fills.value = data.records;
		fillTotal.value = data.total;
	} catch (error) {
		if (current === fillsGeneration) messages.error(errorText(error));
	}
}

async function submit() {
	if (submitting.value) return;
	if (!form.dates?.[0] || !form.dates[1] || !form.initialCash || !form.groups.length) {
		messages.warning(t('factorResearch.required'));
		return;
	}
	const { validationStartDate, outOfSampleStartDate } = form.policy;
	if (Boolean(validationStartDate) !== Boolean(outOfSampleStartDate)
		|| validationStartDate && outOfSampleStartDate
		&& !(form.dates[0] < validationStartDate && validationStartDate < outOfSampleStartDate && outOfSampleStartDate <= form.dates[1])) {
		messages.warning(t('factorReplay.badSampleDates'));
		return;
	}
	const payload = { startDate: form.dates[0], endDate: form.dates[1], initialCash: form.initialCash,
		strategyVersion: options.value?.strategyVersion, groups: [...form.groups].sort(), ...form.policy,
		cutoffAt: form.cutoffAt || undefined };
	const fingerprint = JSON.stringify(payload);
	const key = 'factor-backtest-pending';
	const pending = JSON.parse(sessionStorage.getItem(key) || 'null') as { fingerprint: string; requestId: string } | null;
	const requestId = pending?.fingerprint === fingerprint ? pending.requestId
		: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
	sessionStorage.setItem(key, JSON.stringify({ fingerprint, requestId }));
	submitting.value = true;
	try {
		const { data } = await submitBacktest({ ...payload, requestId });
		sessionStorage.removeItem(key);
		messages.success(t('factorResearch.submitted', { id: data.runId }));
		openRun(data.runId);
		if (runId.value === data.runId) void loadRun();
		getDataList(false);
	} catch (error) {
		messages.error(errorText(error));
	} finally {
		submitting.value = false;
	}
}

function copyFrozen() {
	if (!run.value?.report?.frozenPolicy) return;
	form.dates = [run.value.startDate, run.value.endDate];
	form.initialCash = run.value.initialCash;
	form.groups = [...run.value.groups];
	form.cutoffAt = run.value.cutoffAt;
	form.policy = { ...run.value.report.frozenPolicy };
}

onMounted(async () => {
	try { options.value = (await fetchBacktestOptions()).data; }
	catch (error) { messages.error(errorText(error)); }
});
watch(runId, () => { run.value = null; fills.value = []; fillPage.value = 1; coveragePage.value = 1; trace.value = null; void loadRun(); }, { immediate: true });
watch([fillGroup, fillStock], () => { fillPage.value = 1; void loadFills(); });
onDeactivated(stop);
onBeforeUnmount(stop);
onActivated(() => { if (runId.value) void loadRun(); });
</script>

<style scoped>
.section { margin-top: 16px; }
.curve { height: 320px; margin-top: 16px; }
.dimension { margin-left: 10px; }
</style>
