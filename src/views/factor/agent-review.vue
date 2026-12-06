<template>
	<section class="agent-review">
		<h3>{{ title }}</h3>
		<el-descriptions :column="2" border>
			<el-descriptions-item :label="t('factorAgent.status')">
				<el-tag :type="review.status === 'CONFIRMED' || review.status === 'COMPLETED' ? 'success'
					: review.status === 'FAILED' || review.status === 'EXPIRED' ? 'warning' : 'info'">
					{{ label(review.status) }}
				</el-tag>
			</el-descriptions-item>
			<el-descriptions-item :label="t('factorAgent.returned')">{{ at(review.returnedAt) }}</el-descriptions-item>
			<el-descriptions-item :label="t('factorAgent.finished')">{{ at(review.finishedAt) }}</el-descriptions-item>
			<el-descriptions-item :label="t('factorAgent.deadline')">{{ at(review.deadline) }}</el-descriptions-item>
			<el-descriptions-item v-if="review.workflowRunId" :label="t('factorAgent.run')">{{ review.workflowRunId }}</el-descriptions-item>
			<el-descriptions-item v-if="review.errorCode" :label="t('factorIntraday.reason')">{{ label(review.errorCode) }}</el-descriptions-item>
			<el-descriptions-item v-if="review.result?.decision" :label="t('factorAgent.decision')">{{ label(review.result.decision) }}</el-descriptions-item>
			<el-descriptions-item v-if="review.result?.reason || review.result?.summary" :span="2" :label="t('factorAgent.analysis')">
				{{ review.result.reason || review.result.summary }}
			</el-descriptions-item>
			<el-descriptions-item v-if="review.result?.invalidation" :span="2" :label="t('factorAgent.invalidation')">
				{{ review.result.invalidation }}
			</el-descriptions-item>
		</el-descriptions>
		<ul v-if="review.result?.claims?.length || review.result?.counterclaims?.length" class="agent-claims">
			<li v-for="(claim, index) in review.result?.claims" :key="'claim-' + index">{{ claim }}</li>
			<li v-for="(claim, index) in review.result?.counterclaims" :key="'counter-' + index">{{ t('factorAgent.counter') }} · {{ claim }}</li>
		</ul>
		<el-collapse v-if="review.references?.length">
			<el-collapse-item :title="t('factorAgent.references')">
				<el-table :data="review.references" size="small" row-key="id">
					<el-table-column prop="id" :label="t('factorAgent.sourceId')" min-width="100" />
					<el-table-column :label="t('factorAgent.reference')" min-width="180">
						<template #default="{ row }">
							<span>{{ review.result?.counter_evidence_ids.includes(row.id) ? t('factorAgent.counter') : t('factorAgent.support') }} · </span>
							<template v-if="row.type === 'announcement'">
								<a v-if="publicUrl(row.data.url)" :href="row.data.url" target="_blank" rel="noopener noreferrer">{{ row.data.title }}</a>
								<span v-else>{{ row.data.title }}</span>
								<div v-if="row.data.availableAt">{{ t('factorIntraday.observed') }} {{ at(row.data.availableAt) }}</div>
							</template>
							<span v-else-if="row.type === 'candidate_minute'">{{ t('factorIntraday.minute') }} · {{ at(row.data.minute) }}</span>
							<span v-else-if="typeof row.data === 'number'">{{ row.symbol }} {{ (row.data * 100).toFixed(2) }}%</span>
							<span v-else>{{ t('factorAgent.selectionFactors') }}</span>
						</template>
					</el-table-column>
				</el-table>
			</el-collapse-item>
		</el-collapse>
	</section>
</template>

<script setup lang="ts" name="factorAgentReview">
import { useI18n } from 'vue-i18n';
import type { FactorAgentReview } from '/@/types/factor';

defineProps<{ review: FactorAgentReview; title: string }>();
const { t, te } = useI18n();
const label = (code: string) => te('factorAgent.codes.' + code) ? t('factorAgent.codes.' + code) : code;
const at = (value?: string | null) => value ? value.slice(0, 19).replace('T', ' ') : '—';
const publicUrl = (value?: string) => Boolean(value && /^https?:\/\//i.test(value));
</script>

<style scoped>
.agent-review { margin-block: 18px; }
.agent-review h3 { margin: 0 0 8px; }
.agent-claims { margin: 12px 0; padding-left: 24px; line-height: 1.6; }
</style>
