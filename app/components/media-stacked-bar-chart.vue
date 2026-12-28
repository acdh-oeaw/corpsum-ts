<script lang="ts" setup>
import { getFrequencyAxisKey } from "@/utils/frequency-axis";
import { getQuerySeriesName } from "@/utils/query-display-name";

type Mode = "absolute" | "relative";
const props = defineProps<{
	queries: Array<CorpusQuery>;
	sourceDistributions: Array<Array<IsourceDistribution>>;
	mode: Mode;
	chartMode: "stack" | "bar" | "percent";
	sortOrder?: "ascending" | "descending";
	valueRange?: [number, number];
}>();

const t = useTranslations();

const categories = computed(() => [
	...new Set(
		props.sourceDistributions.flatMap((distribution) => distribution.map(({ media }) => media)),
	),
]);

const series = computed(() => {
	return props.queries.map((query: CorpusQuery, i) => {
		return {
			color: query.color,
			name: getQuerySeriesName(query),
			data: categories.value
				.map((category) => props.sourceDistributions[i]?.find(({ media }) => category === media))
				.map((entry) => (entry ? entry[props.mode] : 0))
				.map((entry, idx) => [categories.value[idx], entry] as [string, number]),
		};
	});
});
const smoothReloadForBarChart = ref(true);
watch(
	() => props.chartMode,
	() => {
		smoothReloadForBarChart.value = false;
		setTimeout(() => {
			smoothReloadForBarChart.value = true;
		}, 1);
	},
);
</script>

<template>
	<Chart
		:chart-type="chartMode"
		:sort-order="sortOrder ?? 'descending'"
		:value-range="valueRange"
		orientation="horizontal"
		:series="series"
		:title="series.map(({ name }) => name).join(', ')"
		:y-axis="t(getFrequencyAxisKey(mode, chartMode))"
	></Chart>
</template>
