<template>
	<div class="layout-padding">
		<div class="layout-padding-auto layout-padding-view">
			<el-form :inline="true" :model="state.queryForm" @submit.prevent="search">
				<el-form-item :label="t('factorIngest.tradeDate')">
					<el-date-picker v-model="state.queryForm.tradeDate" type="date" value-format="YYYY-MM-DD" />
				</el-form-item>
				<el-form-item :label="t('factorIngest.source')">
					<el-select v-model="state.queryForm.source" clearable class="filter-select">
						<el-option label="Tushare" value="TUSHARE" />
					</el-select>
				</el-form-item>
				<el-form-item :label="t('factorIngest.dataset')">
					<el-select v-model="state.queryForm.dataset" clearable class="filter-select">
						<el-option v-for="item in factorDatasets" :key="item" :label="datasetLabel(item)" :value="item" />
					</el-select>
				</el-form-item>
				<el-form-item :label="t('factorIngest.status')">
					<el-select v-model="state.queryForm.status" clearable class="filter-select">
						<el-option v-for="item in factorIngestStatuses" :key="item" :label="statusLabel(item)" :value="item" />
					</el-select>
				</el-form-item>
				<el-form-item>
					<el-button type="primary" native-type="submit" icon="Search" :loading="state.loading">{{ t('common.queryBtn') }}</el-button>
					<el-button v-auth="'factor_ingest_backfill'" icon="Plus" @click="backfillVisible = true">
						{{ t('factorIngest.backfill') }}
					</el-button>
					<el-button v-auth="'factor_ingest_backfill'" @click="archiveVisible = true">{{ t('factorIngest.archiveMinutes') }}</el-button>
				</el-form-item>
			</el-form>

			<el-table
				v-loading="state.loading" :data="state.dataList" :empty-text="t('factorIngest.empty')"
				row-key="id" border @sort-change="changeBatchSort"
			>
				<el-table-column prop="id" :label="t('factorIngest.runId')" min-width="100" sortable="custom" />
				<el-table-column :label="t('factorIngest.dates')" min-width="190">
					<template #default="{ row }">{{ row.startDate === row.endDate ? row.startDate : row.startDate + ' – ' + row.endDate }}</template>
				</el-table-column>
				<el-table-column prop="source" :label="t('factorIngest.source')" width="100" />
				<el-table-column :label="t('factorIngest.dataset')" min-width="135">
					<template #default="{ row }">{{ datasetLabel(row.dataset) }}</template>
				</el-table-column>
				<el-table-column :label="t('factorIngest.status')" min-width="130">
					<template #default="{ row }"><el-tag>{{ statusLabel(row.status) }}</el-tag></template>
				</el-table-column>
				<el-table-column :label="t('factorIngest.counts')" min-width="235">
					<template #default="{ row }">{{ counts(row) }}</template>
				</el-table-column>
				<el-table-column prop="update_time" :label="t('factorIngest.updated')" min-width="215" sortable="custom">
					<template #default="{ row }">{{ row.updatedAt ?? '—' }}</template>
				</el-table-column>
				<el-table-column :label="t('common.action')" width="100" fixed="right">
					<template #default="{ row }">
						<el-button link type="primary" @click="openDetail(row.id)">{{ t('factorIngest.detail') }}</el-button>
					</template>
				</el-table-column>
			</el-table>
			<pagination v-bind="state.pagination" @size-change="sizeChangeHandle" @current-change="currentChangeHandle" />
		</div>

		<el-drawer :model-value="Boolean(detailId)" :title="t('factorIngest.batchDetail')" size="min(850px, 94vw)" @close="closeDetail">
			<div v-loading="detailLoading">
				<el-alert v-if="detailError" :title="detailError" type="error" :closable="false" show-icon />
				<template v-if="batch">
					<el-descriptions :column="2" border>
						<el-descriptions-item :label="t('factorIngest.runId')">{{ batch.id }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorIngest.status')">{{ statusLabel(batch.status) }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorIngest.snapshotId')">{{ batch.snapshotId ?? '—' }}</el-descriptions-item>
						<el-descriptions-item :label="t('factorIngest.updated')">{{ batch.updatedAt ?? '—' }}</el-descriptions-item>
					</el-descriptions>
					<el-alert v-if="batch.error" class="detail-section" :title="issueLabel(batch.error)" type="warning" :closable="false" show-icon />

					<h3 class="detail-section">{{ t('factorIngest.slice') }}</h3>
					<el-table :data="batch.slices" row-key="id" max-height="360">
						<el-table-column prop="tradeDate" :label="t('factorIngest.tradeDate')" width="110" />
						<el-table-column :label="t('factorIngest.dataset')" min-width="120">
							<template #default="{ row }">{{ datasetLabel(row.dataset) }}</template>
						</el-table-column>
						<el-table-column prop="source" :label="t('factorIngest.source')" min-width="135" />
						<el-table-column :label="t('factorIngest.status')" min-width="135">
							<template #default="{ row }">{{ t('factorIngest.coverage.' + row.coverage) }}</template>
						</el-table-column>
						<el-table-column :label="t('factorIngest.counts')" min-width="200">
							<template #default="{ row }">{{ counts(row) }}</template>
						</el-table-column>
						<el-table-column :label="t('factorIngest.issue')" min-width="160">
							<template #default="{ row }">{{ row.error ? issueLabel(row.error) : '—' }}</template>
						</el-table-column>
					</el-table>

					<h3 class="detail-section">{{ t('factorIngest.gaps') }}</h3>
					<el-table :data="gaps" row-key="id" max-height="320">
						<el-table-column prop="tradeDate" :label="t('factorIngest.tradeDate')" width="110" />
						<el-table-column :label="t('factorIngest.dataset')" min-width="125">
							<template #default="{ row }">{{ datasetLabel(row.dataset) }}</template>
						</el-table-column>
						<el-table-column prop="businessKey" :label="t('factorIngest.key')" min-width="155" />
						<el-table-column :label="t('factorIngest.issue')" min-width="180">
							<template #default="{ row }">{{ issueLabel(row.reason) }}</template>
						</el-table-column>
					</el-table>
					<el-pagination
						v-if="gapTotal > 20" v-model:current-page="gapPage" :page-size="20" :total="gapTotal" layout="prev, pager, next"
						@current-change="refreshDetail"
					/>
				</template>
			</div>
		</el-drawer>

		<el-dialog v-model="backfillVisible" :title="t('factorIngest.backfill')" width="min(540px, 94vw)" :close-on-click-modal="false">
			<el-form label-position="top" :model="backfill" @submit.prevent="submitBackfill">
				<el-form-item :label="t('factorIngest.dataset')" required>
					<el-select v-model="backfill.dataset" class="form-control">
						<el-option v-for="item in factorDatasets" :key="item" :label="datasetLabel(item)" :value="item" />
					</el-select>
				</el-form-item>
				<el-form-item :label="t('factorIngest.dates')" required>
					<el-date-picker v-model="backfill.dates" type="daterange" value-format="YYYY-MM-DD" class="form-control" />
				</el-form-item>
				<el-form-item :label="t('factorIngest.reason')" required>
					<el-input v-model="backfill.reason" type="textarea" maxlength="200" show-word-limit />
				</el-form-item>
				<el-button type="primary" native-type="submit" :loading="submitting" :disabled="submitting">{{ t('factorIngest.backfill') }}</el-button>
			</el-form>
		</el-dialog>
		<el-dialog v-model="archiveVisible" :title="t('factorIngest.archiveMinutes')" width="min(520px, 94vw)">
			<el-form label-position="top" @submit.prevent="submitArchive">
				<el-form-item :label="t('factorIngest.tradeDate')" required>
					<el-date-picker v-model="archive.tradeDate" type="date" value-format="YYYY-MM-DD" />
				</el-form-item>
				<el-form-item :label="t('factorIngest.archiveSymbol')" required>
					<el-input v-model.trim="archive.stockCode" placeholder="600000.SH" />
				</el-form-item>
				<el-form-item :label="t('factorIngest.archiveAsset')">
					<el-select v-model="archive.asset">
						<el-option :label="t('factorIngest.archiveStock')" value="STOCK" />
						<el-option :label="t('factorIngest.archiveIndex')" value="INDEX" />
					</el-select>
				</el-form-item>
				<el-alert v-if="archiveResult" :type="archiveResult.received ? 'success' : 'warning'" :closable="false"
					:title="t('factorIngest.archiveResult', { source: archiveResult.source, count: archiveResult.received, status: archiveStatus(archiveResult.status) })" />
				<el-button class="detail-section" type="primary" native-type="submit" :loading="archiving">{{ t('factorIngest.archiveMinutes') }}</el-button>
			</el-form>
		</el-dialog>
	</div>
</template>

<script setup lang="ts" name="factorIngest">
import { computed, onActivated, onDeactivated, onUnmounted, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { archiveReplayMinutes, fetchIngestDetail, fetchIngestGaps, fetchIngestPage, submitIngestBackfill } from '/@/api/factor/ingest';
import { useMessage } from '/@/hooks/message';
import { useTable } from '/@/hooks/table';
import type { BasicTableProps } from '/@/hooks/table';
import { factorDatasets, factorIngestStatuses } from '/@/types/factor';
import type { FactorDataset, FactorIngestBatch, FactorIngestCounts, FactorIngestGap, FactorIngestStatus } from '/@/types/factor';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();
const message = useMessage();

function queryString(key: string) {
	const value = route.query[key];
	return typeof value === 'string' ? value : '';
}

const state = reactive<BasicTableProps>({
	queryForm: { tradeDate: queryString('tradeDate'), source: queryString('source'), dataset: queryString('dataset'), status: queryString('status') },
	pageList: (query) => fetchIngestPage(query).catch((error) => Promise.reject({ msg: errorText(error) })),
});
const { getDataList, sizeChangeHandle, currentChangeHandle, sortChangeHandle } = useTable(state);
const batch = ref<FactorIngestBatch | null>(null);
const gaps = ref<FactorIngestGap[]>([]);
const gapTotal = ref(0);
const gapPage = ref(1);
const detailId = computed(() => queryString('runId'));
const detailLoading = ref(false);
const detailError = ref('');
const backfillVisible = ref(false);
const archiveVisible = ref(false);
const archiving = ref(false);
const archiveResult = ref<{ source: string; received: number; status: string } | null>(null);
const archive = reactive<{ tradeDate: string; stockCode: string; asset: 'STOCK' | 'INDEX' }>({ tradeDate: '', stockCode: '', asset: 'STOCK' });
const submitting = ref(false);
const backfill = reactive<{ dataset: FactorDataset; dates: [string, string] | null; reason: string }>({
	dataset: 'CLOSE', dates: null, reason: '',
});
let detailGeneration = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

const datasetLabel = (dataset: FactorDataset) => t('factorIngest.datasets.' + dataset);
const statusLabel = (status: FactorIngestStatus) => t('factorIngest.statuses.' + status);
const issueLabel = (reason: string) => te('factorIngest.issues.' + reason) ? t('factorIngest.issues.' + reason) : reason;
const archiveStatus = (code: string) => te('factorIngest.archiveStatuses.' + code) ? t('factorIngest.archiveStatuses.' + code) : issueLabel(code);
const counts = (row: FactorIngestCounts) => [row.expectedCount, row.receivedCount, row.suspendedCount, row.gapCount].join(' / ');
const errorText = (error: unknown) => (error as { msg?: string } | null)?.msg || t('factorIngest.requestError');

function changeBatchSort(sort: Parameters<typeof sortChangeHandle>[0]) {
	state.ascs = [];
	state.descs = [];
	sortChangeHandle(sort);
}

function search() {
	const query = { ...route.query };
	for (const key of ['tradeDate', 'source', 'dataset', 'status']) {
		query[key] = (state.queryForm?.[key] as string) || undefined;
	}
	void router.replace({ query });
	getDataList();
}

function openDetail(id: string) {
	void router.replace({ query: { ...route.query, runId: id } });
}

function closeDetail() {
	void router.replace({ query: { ...route.query, runId: undefined } });
}

function stopDetail() {
	detailGeneration++;
	clearTimeout(timer);
}

async function refreshDetail() {
	stopDetail();
	const id = detailId.value;
	if (!id) return;
	const generation = detailGeneration;
	detailLoading.value = !batch.value;
	detailError.value = '';
	try {
		const [detail, missing] = await Promise.all([fetchIngestDetail(id), fetchIngestGaps(id, gapPage.value, 20)]);
		if (generation !== detailGeneration) return;
		batch.value = detail.data;
		gaps.value = missing.data.records;
		gapTotal.value = missing.data.total;
		if (['QUEUED', 'COLLECTING', 'WAITING_DATA'].includes(detail.data.status)) {
			timer = setTimeout(refreshDetail, 5000);
		}
	} catch (error) {
		if (generation === detailGeneration) detailError.value = errorText(error);
	} finally {
		if (generation === detailGeneration) detailLoading.value = false;
	}
}

watch(detailId, () => {
	stopDetail();
	batch.value = null;
	gaps.value = [];
	gapPage.value = 1;
	void refreshDetail();
}, { immediate: true });
onActivated(() => { if (detailId.value) void refreshDetail(); });
onDeactivated(stopDetail);
onUnmounted(stopDetail);

async function submitBackfill() {
	if (submitting.value) return;
	const dates = backfill.dates;
	if (!dates?.[0] || !dates[1] || dates[0] > dates[1] || !backfill.reason.trim()) {
		message.warning(t('factorIngest.validation'));
		return;
	}
	const payload = { dataset: backfill.dataset, startDate: dates[0], endDate: dates[1], reason: backfill.reason.trim() };
	const fingerprint = JSON.stringify(payload);
	const storageKey = 'factor-ingest-pending-backfill';
	let requestId: string;
	const pending = JSON.parse(sessionStorage.getItem(storageKey) || 'null') as { fingerprint: string; requestId: string } | null;
	if (pending?.fingerprint === fingerprint) {
		requestId = pending.requestId;
	} else {
		requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
		sessionStorage.setItem(storageKey, JSON.stringify({ fingerprint, requestId }));
	}
	submitting.value = true;
	try {
		const { data } = await submitIngestBackfill({ ...payload, requestId });
		sessionStorage.removeItem(storageKey);
		backfillVisible.value = false;
		message.success(t('factorIngest.runSubmitted', { id: data.runId }));
		openDetail(data.runId);
		getDataList(false);
	} catch (error) {
		message.error(errorText(error));
	} finally {
		submitting.value = false;
	}
}

async function submitArchive() {
	if (archiving.value) return;
	const stockCode = archive.stockCode.toUpperCase();
	if (!archive.tradeDate || !/^\d{6}\.(SH|SZ)$/.test(stockCode)) {
		message.warning(t('factorIngest.archiveInvalid'));
		return;
	}
	archiving.value = true;
	archiveResult.value = null;
	try {
		archiveResult.value = (await archiveReplayMinutes({ ...archive, stockCode })).data;
	} catch (error) {
		message.error(errorText(error));
	} finally {
		archiving.value = false;
	}
}
</script>

<style scoped>
.filter-select { min-width: 145px; }
.form-control { width: 100%; }
.detail-section { margin-top: 18px; }
</style>
