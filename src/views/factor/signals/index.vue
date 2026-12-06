<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<el-form :model="state.queryForm" inline @submit.prevent="search">
				<el-form-item :label="t('factorIntraday.target')">
					<el-date-picker v-model="state.queryForm.targetDate" type="date" value-format="YYYY-MM-DD" />
				</el-form-item>
				<el-form-item :label="t('factorIntraday.stock')"><el-input v-model.trim="state.queryForm.stockCode" clearable /></el-form-item>
				<el-form-item :label="t('factorIntraday.status')">
					<el-select v-model="state.queryForm.status" clearable style="width: 160px">
						<el-option v-for="status in statuses" :key="status" :value="status" :label="label(status)" />
					</el-select>
				</el-form-item>
				<el-form-item><el-button native-type="submit" type="primary">{{ t('factorIntraday.search') }}</el-button></el-form-item>
			</el-form>
			<el-alert v-if="hasUpdates" class="updates" :title="t('factorIntraday.liveUpdate')" type="info" :closable="false">
				<el-button type="primary" size="small" @click="refresh">{{ t('factorIntraday.refresh') }}</el-button>
			</el-alert>
			<el-table v-loading="state.loading" :data="state.dataList" border row-key="signalId" :empty-text="t('factorIntraday.none')">
				<el-table-column prop="selectionDate" :label="t('factorIntraday.selection')" min-width="110" />
				<el-table-column prop="targetDate" :label="t('factorIntraday.target')" min-width="110" />
				<el-table-column prop="stockCode" :label="t('factorIntraday.stock')" min-width="105" />
				<el-table-column :label="t('factorIntraday.trigger')" min-width="170">
					<template #default="{ row }">{{ at(row.triggerMinute) }}</template>
				</el-table-column>
				<el-table-column :label="t('factorIntraday.received')" min-width="170">
					<template #default="{ row }">{{ at(row.receivedAt) }}</template>
				</el-table-column>
				<el-table-column prop="referencePrice" :label="t('factorIntraday.price')" width="115" />
				<el-table-column :label="t('factorIntraday.status')" min-width="120">
					<template #default="{ row }"><el-tag>{{ label(row.status) }}</el-tag></template>
				</el-table-column>
				<el-table-column :label="t('factorAgent.status')" min-width="130">
					<template #default="{ row }">{{ row.agent ? t('factorAgent.codes.' + row.agent.status) : '—' }}</template>
				</el-table-column>
				<el-table-column :label="t('common.action')" width="80">
					<template #default="{ row }">
						<el-button type="primary" link @click="open(row.signalId)">{{ t('factorIntraday.detail') }}</el-button>
					</template>
				</el-table-column>
			</el-table>
			<pagination v-bind="state.pagination" @size-change="sizeChangeHandle" @current-change="currentChangeHandle" />
		</div>
		<el-drawer v-model="opened" :title="signal ? signal.stockCode + ' · ' + label(signal.status) : t('factorIntraday.signals')" size="min(850px, 96vw)">
			<section v-if="signal?.evidence" v-loading="loading">
				<el-descriptions :column="2" border>
					<el-descriptions-item :label="t('factorIntraday.selection')">{{ signal.selectionDate }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.target')">{{ signal.targetDate }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.trigger')">{{ at(signal.triggerMinute) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.received')">{{ at(signal.receivedAt) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.price')">{{ signal.referencePrice }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.holdLow')">{{ signal.evidence.pullbackLow }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.confirmation')">{{ label(signal.evidence.confirmedBy) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.card')">
						<router-link v-auth="'factor_card_view'" :to="{ path: '/factor/cards/index',
							query: { cardId: signal.cardId, version: signal.cardVersion, targetDate: signal.targetDate, stockCode: signal.stockCode } }">
							#{{ signal.cardId }} · v{{ signal.cardVersion }}
						</router-link>
					</el-descriptions-item>
				</el-descriptions>
				<el-alert v-if="signal.invalidation" class="invalidation" type="warning" :closable="false"
					:title="`${t('factorIntraday.postTrigger')} · ${label(signal.invalidation.reason)}`"
					:description="`${at(signal.invalidation.minute)} · ${t('factorIntraday.observed')} ${at(signal.invalidation.visibleAt)}`" />
				<AgentReview v-if="signal.agent" :review="signal.agent" :title="t('factorAgent.heading')" />
				<h3>{{ t('factorIntraday.minutePoints') }}</h3>
				<VChart :option="chart" autoresize class="minute-chart" />
				<el-collapse>
					<el-collapse-item :title="t('factorIntraday.minutePoints')">
						<el-table :data="signal.evidence.minutes" height="270" size="small" row-key="minute">
							<el-table-column :label="t('factorIntraday.minute')" min-width="170">
								<template #default="{ row }">{{ at(row.minute) }}</template>
							</el-table-column>
							<el-table-column prop="close" :label="t('factorIntraday.close')" />
							<el-table-column :label="t('factorIntraday.vwap')">
								<template #default="{ row }">{{ row.vwap?.toFixed(4) ?? '—' }}</template>
							</el-table-column>
							<el-table-column :label="t('factorIntraday.gap')" width="105">
								<template #default="{ row }"><el-tag v-if="row.gap" type="warning">{{ t('factorIntraday.gap') }}</el-tag></template>
							</el-table-column>
						</el-table>
					</el-collapse-item>
				</el-collapse>
				<h3>{{ t('factorIntraday.strength') }}</h3>
				<el-descriptions :column="2" border>
					<el-descriptions-item :label="t('factorIntraday.coverage')">{{ signal.evidence.strength.valid }} / {{ signal.evidence.strength.total }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.breadth')">{{ percent(signal.evidence.strength.positive / signal.evidence.strength.valid) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.median')">{{ percent(signal.evidence.strength.median) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.benchmarkReturn')">{{ percent(signal.evidence.strength.benchmark) }}</el-descriptions-item>
					<el-descriptions-item v-for="(value, code) in signal.evidence.strength.peerReturns" :key="code" :label="String(code)">
						{{ percent(value) }}
					</el-descriptions-item>
				</el-descriptions>
			</section>
			<el-skeleton v-else-if="loading" animated />
		</el-drawer>
	</div>
</template>

<script setup lang="ts" name="factorSignals">
import { useI18n } from 'vue-i18n';
import { use } from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import VChart from 'vue-echarts';
import { ElNotification } from 'element-plus';
import AgentReview from '/@/views/factor/agent-review.vue';
import { fetchSignal, fetchSignalChanges, fetchSignals } from '/@/api/factor/intraday';
import { useMessage } from '/@/hooks/message';
import { useTable } from '/@/hooks/table';
import type { BasicTableProps } from '/@/hooks/table';
import type { RuleSignal } from '/@/types/factor';

use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent]);

const { t, te } = useI18n();
const route = useRoute();
const messages = useMessage();
const statuses = ['RULE_TRIGGERED', 'RULE_INVALIDATED'];
const queryString = (key: string) => typeof route.query[key] === 'string' ? String(route.query[key]) : '';
const label = (status: string) => te('factorIntraday.states.' + status) ? t('factorIntraday.states.' + status) : status;
const at = (value: string) => value.slice(0, 19).replace('T', ' ');
const percent = (value: number) => (value * 100).toFixed(2) + '%';
const state = reactive<BasicTableProps>({
	queryForm: { targetDate: queryString('targetDate'), stockCode: queryString('stockCode'), status: '' },
	pageList: fetchSignals,
});
const { getDataList, sizeChangeHandle, currentChangeHandle } = useTable(state);
const opened = ref(false);
const loading = ref(false);
const signal = ref<RuleSignal | null>(null);
const hasUpdates = ref(false);
let lastRequest = 0;
let cursor = '0';
let initialSync = true;
let polling = false;
let timer: ReturnType<typeof setInterval> | undefined;

const chart = computed<EChartsCoreOption>(() => {
	const points = signal.value?.evidence?.minutes || [];
	const trigger = signal.value?.triggerMinute.slice(11, 16);
	const times = points.map(point => point.minute.slice(11, 16));
	return {
		tooltip: { trigger: 'axis' },
		legend: { top: 0 },
		grid: { top: 35, left: 58, right: 28, bottom: 34 },
		xAxis: { type: 'category', data: times, boundaryGap: false },
		yAxis: { type: 'value', scale: true },
		series: [
			{ name: t('factorIntraday.close'), type: 'line', showSymbol: false, connectNulls: false,
				data: points.map(point => point.gap ? null : point.close) },
			{ name: t('factorIntraday.vwap'), type: 'line', showSymbol: false, connectNulls: false,
				data: points.map(point => point.gap ? null : point.vwap) },
			{ name: t('factorIntraday.trigger'), type: 'line', symbol: 'diamond', symbolSize: 12,
				data: times.map(time => time === trigger ? signal.value?.referencePrice : null) },
		],
	};
});

function refresh() {
	hasUpdates.value = false;
	void getDataList();
	if (opened.value && signal.value) void open(signal.value.signalId);
}

function search() {
	if (state.pagination) state.pagination.current = 1;
	refresh();
}

async function open(id: string) {
	const current = ++lastRequest;
	opened.value = true;
	loading.value = true;
	if (signal.value?.signalId !== id) signal.value = null;
	try {
		const { data } = await fetchSignal(id);
		if (current === lastRequest && opened.value) signal.value = data;
	} catch {
		if (current === lastRequest) messages.error(t('factorIntraday.error'));
	} finally {
		if (current === lastRequest) loading.value = false;
	}
}

async function pollChanges() {
	if (polling || document.hidden) return;
	polling = true;
	try {
		const { data } = await fetchSignalChanges(cursor, 100);
		cursor = data.nextCursor;
		const relevant = data.items.filter(({ signal: row }) =>
			(!state.queryForm.targetDate || row.targetDate === state.queryForm.targetDate)
			&& (!state.queryForm.stockCode || row.stockCode === state.queryForm.stockCode));
		if (!initialSync && relevant.length) {
			hasUpdates.value = true;
			if (opened.value && signal.value && relevant.some(item => item.signal.signalId === signal.value?.signalId)) {
				void open(signal.value.signalId);
			}
			relevant.filter(item => item.changeType === 'AGENT_CONFIRMED'
				&& !relevant.some(later => later.signal.signalId === item.signal.signalId && later.changeType === 'INVALIDATED'))
				.forEach(item => {
					ElNotification.success({
						title: t('factorAgent.confirmedUpdate', { stock: item.signal.stockCode }),
						message: at(item.changedAt),
						onClick: () => void open(item.signal.signalId),
					});
				});
		}
		if (!data.hasMore && initialSync) {
			initialSync = false;
			void getDataList();
		}
	} catch {
		// The cursor stays on the last successful page and will be retried.
	} finally {
		polling = false;
	}
}

onMounted(() => {
	const suppliedSignal = queryString('signalId');
	if (suppliedSignal) void open(suppliedSignal);
	void pollChanges();
	timer = setInterval(() => void pollChanges(), 5000);
});
onBeforeUnmount(() => {
	if (timer !== undefined) clearInterval(timer);
});
</script>

<style scoped>
.updates { margin-bottom: 16px; }
.invalidation { margin-top: 16px; }
.minute-chart { height: 305px; }
h3 { margin: 20px 0 8px; }
</style>
