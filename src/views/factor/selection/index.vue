<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<el-form inline :model="state.queryForm" @submit.prevent="search">
				<el-form-item :label="t('factorResearch.target')">
					<el-date-picker v-model="state.queryForm.targetDate" type="date" value-format="YYYY-MM-DD" />
				</el-form-item>
				<el-form-item><el-button type="primary" native-type="submit">{{ t('factorResearch.search') }}</el-button></el-form-item>
			</el-form>
			<el-table v-loading="state.loading" :data="state.dataList" :empty-text="t('factorResearch.noSelection')" border row-key="id">
				<el-table-column prop="id" :label="t('factorResearch.runId')" width="100" />
				<el-table-column prop="tradeDate" :label="t('factorResearch.decision')" min-width="125" />
				<el-table-column prop="targetDate" :label="t('factorResearch.target')" min-width="125" />
				<el-table-column prop="strategyVersion" :label="t('factorResearch.version')" min-width="155" />
				<el-table-column :label="t('factorResearch.gate')" min-width="100">
					<template #default="{ row }">{{ label(row.gateStatus) }}</template>
				</el-table-column>
				<el-table-column :label="t('factorResearch.status')" min-width="100">
					<template #default="{ row }"><el-tag>{{ label(row.status) }}</el-tag></template>
				</el-table-column>
				<el-table-column prop="selectedCount" :label="t('factorResearch.selected')" width="88" />
				<el-table-column :label="t('common.action')" width="100">
					<template #default="{ row }">
						<el-button link type="primary" @click="selectRun(row.id)">{{ t('factorResearch.details') }}</el-button>
					</template>
				</el-table-column>
			</el-table>
			<pagination v-bind="state.pagination" @size-change="sizeChangeHandle" @current-change="currentChangeHandle" />

			<section v-if="runId" class="section" v-loading="loading">
				<el-descriptions v-if="run" :column="3" border>
					<el-descriptions-item :label="t('factorResearch.runId')">{{ run.id }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorResearch.snapshot')">{{ run.snapshotId }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorResearch.coverage')">{{ percentage(run.detail.industryCoverage) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorResearch.breadth')">{{ percentage(run.detail.breadth) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorResearch.downLimit')">{{ percentage(run.detail.downLimitRatio) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorResearch.momentum')">{{ percentage(run.detail.priorLeaderMedian) }}</el-descriptions-item>
				</el-descriptions>
				<el-alert v-if="run?.reason" class="section" :title="reason(run.reason)" type="info" :closable="false" />
				<el-tabs v-if="run?.status === 'READY'" v-model="tab" class="section">
					<el-tab-pane :label="t('factorResearch.candidate')" name="candidate" />
					<el-tab-pane :label="t('factorResearch.nearMiss')" name="nearMiss" />
					<el-tab-pane :label="t('factorResearch.sector')" name="sector" />
					<el-tab-pane :label="t('factorResearch.all')" name="all" />
				</el-tabs>
				<template v-if="run?.status === 'READY'">
					<el-table :data="ranks" border row-key="id">
						<el-table-column prop="rankNo" :label="t('factorResearch.rank')" width="72" />
						<el-table-column prop="objectCode" :label="t('factorResearch.code')" min-width="120" />
						<el-table-column :label="t('factorResearch.name')" min-width="150">
							<template #default="{ row }">{{ row.detail.name || '—' }}</template>
						</el-table-column>
						<el-table-column prop="sectorCode" :label="t('factorResearch.sector')" min-width="115" />
						<el-table-column :label="t('factorResearch.score')" min-width="90">
							<template #default="{ row }">{{ row.score == null ? '—' : row.score.toFixed(4) }}</template>
						</el-table-column>
						<el-table-column :label="t('factorResearch.reason')" min-width="165">
							<template #default="{ row }">{{ reason(row.detail.reason) }}</template>
						</el-table-column>
						<el-table-column :label="t('factorResearch.factors')" width="100">
							<template #default="{ row }">
								<el-button link type="primary" @click="activeRank = row">{{ t('factorResearch.details') }}</el-button>
							</template>
						</el-table-column>
						<el-table-column :label="t('factorIntraday.cards')" min-width="112">
							<template #default="{ row }">
								<router-link v-if="row.selectionStatus === 'SELECTED'" v-auth="'factor_card_view'"
									:to="{ path: '/factor/cards/index', query: { selectionRunId: runId, targetDate: run?.targetDate, stockCode: row.objectCode } }">
									{{ t('factorIntraday.openCards') }}
								</router-link>
							</template>
						</el-table-column>
					</el-table>
					<el-pagination v-model:current-page="rankPage" :total="rankTotal" :page-size="20" layout="prev, pager, next" @current-change="loadRun" />
				</template>
			</section>
		</div>
		<el-dialog :model-value="Boolean(activeRank)" :title="t('factorResearch.factors')" @close="activeRank = null" width="min(640px, 95vw)">
			<el-descriptions v-if="activeRank" :column="1" border>
				<el-descriptions-item v-for="(value, key) in activeRank.detail" :key="key" :label="factorLabel(String(key))">
					{{ factorValue(String(key), value) }}
				</el-descriptions-item>
			</el-descriptions>
		</el-dialog>
	</div>
</template>

<script setup lang="ts" name="factorSelection">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { fetchRanking, fetchSelection, fetchSelections } from '/@/api/factor/research';
import { useMessage } from '/@/hooks/message';
import { useTable } from '/@/hooks/table';
import type { BasicTableProps } from '/@/hooks/table';
import type { FactorRank, FactorSelection } from '/@/types/factor';

const { t, te, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const messages = useMessage();
const label = (value: string) => t('factorResearch.states.' + value);
const reason = (value: unknown) => typeof value !== 'string' || !value ? '—'
	: te('factorResearch.reasons.' + value) ? t('factorResearch.reasons.' + value) : value;
const percentage = (value?: number) => value == null ? '—' : (value * 100).toFixed(2) + '%';
const errorText = (error: unknown) => (error as { msg?: string } | null)?.msg || t('factorResearch.requestError');
const factorLabel = (key: string) => te('factorResearch.fields.' + key) ? t('factorResearch.fields.' + key) : key;
const rateFields = new Set(['returnRate', 'closePosition', 'relativeStrength', 'relativeReturn',
	'coverage', 'breadth', 'relativePercentile', 'breadthPercentile', 'amountPercentile', 'closePercentile']);

function factorValue(key: string, value: string | number | boolean | null) {
	if (key === 'reason') return reason(value);
	if (value === null) return '—';
	if (typeof value === 'boolean') return t(value ? 'factorResearch.yes' : 'factorResearch.no');
	if (typeof value !== 'number') return value;
	if (rateFields.has(key)) return percentage(value);
	return new Intl.NumberFormat(locale.value, { maximumFractionDigits: 4 }).format(value);
}

const state = reactive<BasicTableProps>({
	queryForm: { targetDate: typeof route.query.targetDate === 'string' ? route.query.targetDate : '' },
	pageList: (query) => fetchSelections(query).catch((error) => Promise.reject({ msg: errorText(error) })),
});
const { getDataList, sizeChangeHandle, currentChangeHandle } = useTable(state);
const routeRun = computed(() => typeof route.query.runId === 'string' ? route.query.runId : '');
const runId = computed(() => routeRun.value || state.dataList?.[0]?.id || '');
const run = ref<FactorSelection | null>(null);
const ranks = ref<FactorRank[]>([]);
const activeRank = ref<FactorRank | null>(null);
const rankTotal = ref(0);
const rankPage = ref(1);
const loading = ref(false);
const tab = ref('candidate');
let generation = 0;

function selectRun(id: string) {
	void router.replace({ query: { ...route.query, runId: id } });
}

function search() {
	void router.replace({ query: { ...route.query, runId: undefined, targetDate: state.queryForm.targetDate || undefined } });
	getDataList();
}

async function loadRun() {
	const id = runId.value;
	const current = ++generation;
	if (!id) { run.value = null; ranks.value = []; return; }
	loading.value = true;
	const query = { kind: tab.value === 'sector' ? 'SECTOR' : 'STOCK',
		selectionStatus: tab.value === 'candidate' ? 'SELECTED' : tab.value === 'nearMiss' ? 'NEAR_MISS' : undefined,
		current: rankPage.value, size: 20 };
	try {
		const [details, ranking] = await Promise.all([fetchSelection(id), fetchRanking(id, query)]);
		if (current !== generation) return;
		run.value = details.data;
		ranks.value = ranking.data.records;
		rankTotal.value = ranking.data.total;
	} catch (error) {
		if (current === generation) messages.error(errorText(error));
	} finally {
		if (current === generation) loading.value = false;
	}
}
watch([runId, tab], () => { rankPage.value = 1; void loadRun(); }, { immediate: true });
onBeforeUnmount(() => { generation++; });
</script>

<style scoped>
.section { margin-top: 16px; }
</style>
