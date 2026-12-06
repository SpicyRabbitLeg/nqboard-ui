<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<el-form inline :model="state.queryForm" @submit.prevent="search">
				<el-form-item :label="t('factorIntraday.target')">
					<el-date-picker v-model="state.queryForm.targetDate" type="date" value-format="YYYY-MM-DD" />
				</el-form-item>
				<el-form-item :label="t('factorIntraday.stock')"><el-input v-model.trim="state.queryForm.stockCode" clearable /></el-form-item>
				<el-form-item :label="t('factorIntraday.sector')"><el-input v-model.trim="state.queryForm.sectorCode" clearable /></el-form-item>
				<el-form-item :label="t('factorIntraday.run')"><el-input v-model.trim="state.queryForm.selectionRunId" clearable /></el-form-item>
				<el-form-item :label="t('factorIntraday.status')">
					<el-select v-model="state.queryForm.status" clearable style="width: 155px">
						<el-option v-for="status in statuses" :key="status" :label="label(status)" :value="status" />
					</el-select>
				</el-form-item>
				<el-form-item><el-button native-type="submit" type="primary">{{ t('factorIntraday.search') }}</el-button></el-form-item>
			</el-form>

			<el-alert v-if="health" class="block" :title="`${health.targetDate} · ${label(health.status)}`"
				:type="health.status === 'WAITING_SELECTION' ? 'warning' : 'info'" :closable="false">
				<span v-if="health.updatedAt">{{ t('factorIntraday.availableFrom') }} {{ at(health.updatedAt) }}</span>
				<span v-if="health.feeds?.benchmarkMinutes"> · {{ t('factorIntraday.indexFeed') }} {{ label(health.feeds.benchmarkMinutes) }}</span>
				<span v-if="health.feeds?.stockMinutes"> · {{ t('factorIntraday.stockFeed') }} {{ label(health.feeds.stockMinutes) }}</span>
			</el-alert>

			<el-table v-loading="state.loading" :data="state.dataList" :empty-text="t('factorIntraday.none')" border row-key="cardId">
				<el-table-column prop="selectionDate" :label="t('factorIntraday.selection')" min-width="115" />
				<el-table-column prop="targetDate" :label="t('factorIntraday.target')" min-width="115" />
				<el-table-column prop="stockCode" :label="t('factorIntraday.stock')" min-width="110" />
				<el-table-column prop="stockName" :label="t('factorIntraday.name')" min-width="105" />
				<el-table-column prop="sectorCode" :label="t('factorIntraday.sector')" min-width="105" />
				<el-table-column :label="t('factorIntraday.status')" min-width="120">
					<template #default="{ row }"><el-tag>{{ label(row.status) }}</el-tag></template>
				</el-table-column>
				<el-table-column prop="activeVersion" :label="t('factorIntraday.version')" width="75" />
				<el-table-column :label="t('common.action')" width="90">
					<template #default="{ row }">
						<el-button type="primary" link @click="open(row.cardId)">{{ t('factorIntraday.detail') }}</el-button>
					</template>
				</el-table-column>
			</el-table>
			<pagination v-bind="state.pagination" @size-change="sizeChangeHandle" @current-change="currentChangeHandle" />
		</div>

		<el-drawer v-model="opened" :title="card ? card.stockCode + ' ' + card.stockName : t('factorIntraday.cards')" size="min(850px, 96vw)">
			<section v-if="card?.plan && card.version" v-loading="loading">
				<el-descriptions :column="2" border>
					<el-descriptions-item :label="t('factorIntraday.selection')">{{ card.selectionDate }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.target')">{{ card.targetDate }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.run')">
						<router-link v-auth="'factor_selection_view'" :to="{ path: '/factor/selection/index', query: { runId: card.selectionRunId } }">
							{{ card.selectionRunId }}
						</router-link>
					</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.benchmark')">{{ card.plan.benchmarkCode }} · {{ card.plan.benchmarkClose ?? '—' }}</el-descriptions-item>
				</el-descriptions>
				<el-form inline class="block with-top">
					<el-form-item :label="t('factorIntraday.selectedVersion')">
						<el-select :model-value="card.version.version" @change="changeVersion" style="width: 225px">
							<el-option v-for="version in card.versions" :key="version.version" :value="version.version"
								:label="`v${version.version} · ${label(version.stage)}`" />
						</el-select>
					</el-form-item>
					<el-form-item>
						<router-link v-auth="'factor_signal_view'" :to="{ path: '/factor/signals/index', query: { targetDate: card.targetDate, stockCode: card.stockCode } }">
							{{ t('factorIntraday.openSignals') }}
						</router-link>
					</el-form-item>
				</el-form>
				<div class="versions">
					<el-descriptions v-for="version in compared" :key="version.version" :column="1" border
						:title="`v${version.version} · ${label(version.stage)}`">
						<el-descriptions-item :label="t('factorIntraday.cutoff')">{{ at(version.cutoff) }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorIntraday.status')">{{ label(version.status) }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorIntraday.auction')">{{ label(version.evidence.auctionStatus) }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorIntraday.announcementSource')">{{ label(version.evidence.announcementSource) }}</el-descriptions-item>
						<el-descriptions-item v-if="version.evidence.late" :label="t('factorIntraday.late')">{{ at(version.evidence.generatedAt) }}</el-descriptions-item>
					</el-descriptions>
				</div>
				<el-descriptions :column="2" border class="with-top">
					<el-descriptions-item :label="t('factorIntraday.auctionSource')">{{ label(card.version.evidence.auctionSource) }} · {{ at(card.version.evidence.auctionObservedAt) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.confirmation')">{{ label(card.version.evidence.confirmedBy) }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.price')">{{ card.version.evidence.auction?.price ?? '—' }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.amount')">{{ card.version.evidence.auction?.amount ?? '—' }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.volume')">{{ card.version.evidence.auction?.vol ?? '—' }}</el-descriptions-item>
					<el-descriptions-item :label="t('factorIntraday.reason')">{{ label(card.version.evidence.reason) }}</el-descriptions-item>
				</el-descriptions>

				<h3>{{ t('factorIntraday.announcements') }}</h3>
				<el-table :data="card.version.evidence.announcements || []" :empty-text="t('factorIntraday.noEvidence')" size="small" row-key="id">
					<el-table-column :label="t('factorIntraday.announcements')" min-width="200">
						<template #default="{ row }">
							<a v-if="publicUrl(row.url)" :href="row.url" target="_blank" rel="noopener noreferrer">{{ row.title }}</a>
							<span v-else>{{ row.title }}</span>
						</template>
					</el-table-column>
					<el-table-column :label="t('factorIntraday.published')" width="175">
						<template #default="{ row }">{{ at(row.eventAt) }}</template>
					</el-table-column>
					<el-table-column :label="t('factorIntraday.observed')" width="175">
						<template #default="{ row }">{{ at(row.availableAt) }}</template>
					</el-table-column>
				</el-table>

				<AgentReview v-if="card.versions[0]?.agent" :review="card.versions[0].agent"
					:title="t('factorAgent.preopen')" />
				<h3>{{ t('factorIntraday.rules') }}</h3>
				<ul class="rules">
					<li>{{ t('factorIntraday.setup', { min: card.plan.minPeers, coverage: percent(card.plan.minCoverage) }) }}</li>
					<li>{{ t('factorIntraday.pullback', { band: percent(card.plan.band), window: card.plan.maxMinutes }) }}</li>
					<li>{{ t('factorIntraday.invalidationRule', { grace: card.plan.graceSeconds }) }}</li>
				</ul>
				<h3>{{ t('factorIntraday.peers') }}</h3>
				<el-table :data="card.plan.peers" size="small" row-key="code">
					<el-table-column prop="code" :label="t('factorIntraday.stock')" />
					<el-table-column prop="lastClose" :label="t('factorIntraday.lastClose')" />
					<el-table-column prop="turnoverYuan" :label="t('factorIntraday.turnover')" min-width="130" />
				</el-table>
				<el-collapse class="with-top">
					<el-collapse-item :title="`${t('factorIntraday.factors')} · ${t('factorIntraday.rank')} ${card.plan.rank}`">
						<el-descriptions :column="2" border>
							<el-descriptions-item v-for="(value, key) in card.plan.selectionFactors" :key="key"
								:label="te('factorResearch.fields.' + key) ? t('factorResearch.fields.' + key) : String(key)">
								{{ value ?? '—' }}
							</el-descriptions-item>
						</el-descriptions>
					</el-collapse-item>
				</el-collapse>
			</section>
			<el-skeleton v-else-if="loading" animated />
		</el-drawer>
	</div>
</template>

<script setup lang="ts" name="factorCards">
import { useI18n } from 'vue-i18n';
import AgentReview from '/@/views/factor/agent-review.vue';
import { fetchCard, fetchCards, fetchIntradayStatus } from '/@/api/factor/intraday';
import { useMessage } from '/@/hooks/message';
import { useTable } from '/@/hooks/table';
import type { BasicTableProps } from '/@/hooks/table';
import type { IntradayDay, ScenarioCard } from '/@/types/factor';

const { t, te } = useI18n();
const route = useRoute();
const messages = useMessage();
const statuses = ['AWAITING_AUCTION', 'OBSERVING', 'ACTIVE', 'TRIGGERED', 'CANCELLED', 'INVALIDATED', 'INDETERMINATE', 'EXPIRED'];
const queryString = (key: string) => typeof route.query[key] === 'string' ? String(route.query[key]) : '';
const label = (code?: string) => code ? te('factorIntraday.states.' + code) ? t('factorIntraday.states.' + code) : code : '—';
const at = (value?: string | null) => value ? value.slice(0, 19).replace('T', ' ') : '—';
const percent = (value: number) => (value * 100).toLocaleString(undefined, { maximumFractionDigits: 2 }) + '%';
const publicUrl = (url: string) => /^https?:\/\//i.test(url);
const state = reactive<BasicTableProps>({
	queryForm: { targetDate: queryString('targetDate'), stockCode: queryString('stockCode'),
		selectionRunId: queryString('selectionRunId'), status: '', sectorCode: '' },
	pageList: fetchCards,
});
const { getDataList, sizeChangeHandle, currentChangeHandle } = useTable(state);
const health = ref<IntradayDay | null>(null);
const card = ref<ScenarioCard | null>(null);
const opened = ref(false);
const loading = ref(false);
const compared = computed(() => card.value?.versions.filter(version =>
	version.version === 1 || version.version === card.value?.version?.version) || []);
let versionRequest = 0;
let healthRequest = 0;

async function loadHealth() {
	const current = ++healthRequest;
	const date = state.queryForm.targetDate || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
	try {
		const { data } = await fetchIntradayStatus(date);
		if (current === healthRequest) health.value = data;
	} catch {
		if (current === healthRequest) health.value = null;
	}
}

function search() {
	if (state.pagination) state.pagination.current = 1;
	void getDataList();
	void loadHealth();
}

async function open(id: string, version?: number) {
	const current = ++versionRequest;
	opened.value = true;
	loading.value = true;
	if (card.value?.cardId !== id) card.value = null;
	try {
		const { data } = await fetchCard(id, version);
		if (current === versionRequest && opened.value) card.value = data;
	} catch {
		if (current === versionRequest) messages.error(t('factorIntraday.error'));
	} finally {
		if (current === versionRequest) loading.value = false;
	}
}

function changeVersion(version: number) {
	if (card.value) void open(card.value.cardId, version);
}

onMounted(() => {
	void loadHealth();
	const id = queryString('cardId');
	if (id) void open(id, Number(queryString('version')) || undefined);
});
</script>

<style scoped>
.block { margin-bottom: 16px; }
.with-top { margin-top: 16px; }
.versions { display: grid; grid-template-columns: repeat(auto-fit, minmax(245px, 1fr)); gap: 14px; }
.rules { padding-left: 22px; line-height: 1.7; }
h3 { margin: 20px 0 8px; }
</style>
