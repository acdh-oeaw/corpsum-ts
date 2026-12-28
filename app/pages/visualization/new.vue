<script setup lang="ts">
import DataDisplayCollocations from "@/components/data-display/data-display-collocations.vue";
import DataDisplayMediaSource from "@/components/data-display/data-display-media-source.vue";
import DataDisplayMediaType from "@/components/data-display/data-display-media-type.vue";
import DataDisplayRegionalFrequencies from "@/components/data-display/data-display-regional-frequencies.vue";
import DataDisplayTemporalFrequencyDistribution from "@/components/data-display/data-display-temporal-frequency-distribution.vue";
import DataDisplayWordFormFrequencies from "@/components/data-display/data-display-word-form-frequencies.vue";
import { metadataMappingEditorEnabled } from "@/config/metadata-mapping-editor";
import {
	type CorpusMetadataSemantic,
	type VisualizationSettingsByType,
	type VisualizationSettingsState,
	type VisualizationType,
	createVisualizationSettingsState,
	getEditableVisualizationMetadataSemantics,
	getDefaultVisualizationSettings,
	normalizeVisualizationSettings,
	serializeVisualizationSettingsState,
	temporalFrequencyDistributionType,
} from "@/lib/visualization-types";
import type { QueryListItem } from "~/server/api/queries.get.ts";

const t = useTranslations();
const localeRoute = useLocaleRoute();
const {
	data: queries,
	error: queriesError,
	pending: queriesPending,
	refresh: retryQueries,
} = await useFetch<Array<QueryListItem>>("/api/queries", {});

const queriesList = computed(() => queries.value ?? []);

const name = ref("");
const selectedQueries = ref<Array<string>>([]);
const selectedVisualizations = ref<Array<VisualizationType>>([]);
const settingsByType = ref<VisualizationSettingsState>(createVisualizationSettingsState([], []));
const settingsText = computed(() =>
	JSON.stringify(
		serializeVisualizationSettingsState(selectedVisualizations.value, settingsByType.value),
	),
);
const dataText = ref("[]");
const formError = ref("");
const isSaving = ref(false);
const formId = "visualization-form";
const dialogOpen = ref(false);
const tempSelectedQueries = ref<Array<string>>([]);

const toggleVisualizationSelection = (
	value: VisualizationType,
	checked: boolean | "indeterminate",
) => {
	const items = [...selectedVisualizations.value];
	if (checked) {
		if (!items.includes(value)) {
			items.push(value);
		}
		if (settingsByType.value[value] === undefined) {
			settingsByType.value = {
				...settingsByType.value,
				[value]: getDefaultVisualizationSettings(value),
			};
		}
		selectedVisualizations.value = items;
		return;
	}
	selectedVisualizations.value = items.filter((item) => item !== value);
};

const selectedQueryItems = computed(() =>
	queriesList.value.filter((query) => selectedQueries.value.includes(query._id)),
);

const availableQueryItems = computed(() =>
	queriesList.value.filter((query) => !selectedQueries.value.includes(query._id)),
);
const { buildCorpusQuery } = useCorpusQueryBuilder();
const corpusQueries = computed(() =>
	selectedQueryItems.value.map((item, index) => buildCorpusQuery(item, index)),
);
const {
	mappingsForQueries: temporalMetadataMappings,
	mappingsStatus: temporalMappingsStatus,
	refreshMappings: refreshTemporalMappings,
} = await useCorpusMetadataMappings(corpusQueries, "temporal");
const editableMetadataSemantics = computed<Array<CorpusMetadataSemantic>>(() => [
	...new Set(selectedVisualizations.value.flatMap(getEditableVisualizationMetadataSemantics)),
]);

function getSettings<TType extends VisualizationType>(type: TType) {
	return normalizeVisualizationSettings(type, settingsByType.value[type]);
}

function updateVisualizationSettings<TType extends VisualizationType>(
	type: TType,
	settings: VisualizationSettingsByType[TType],
) {
	settingsByType.value = {
		...settingsByType.value,
		[type]: normalizeVisualizationSettings(type, settings),
	};
}

const openDialog = () => {
	tempSelectedQueries.value = [...selectedQueries.value];
	dialogOpen.value = true;
};

const toggleTempSelected = (id: string, checked: boolean | "indeterminate") => {
	const items = [...tempSelectedQueries.value];
	if (checked) {
		if (!items.includes(id)) items.push(id);
		tempSelectedQueries.value = items;
		return;
	}
	tempSelectedQueries.value = items.filter((item) => item !== id);
};

const toggleTempSelectedRow = (id: string) => {
	const items = [...tempSelectedQueries.value];
	if (items.includes(id)) {
		tempSelectedQueries.value = items.filter((item) => item !== id);
		return;
	}
	items.push(id);
	tempSelectedQueries.value = items;
};

const applySelection = () => {
	selectedQueries.value = [...tempSelectedQueries.value];
	dialogOpen.value = false;
};

const removeQuery = (id: string) => {
	selectedQueries.value = selectedQueries.value.filter((queryId) => queryId !== id);
};

const parseJsonArray = (value: string): Array<unknown> | null => {
	if (!value.trim()) return [];
	try {
		const parsed = JSON.parse(value);
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
};

async function save() {
	formError.value = "";
	if (isSaving.value) return;
	if (!name.value.trim()) {
		formError.value = t("VisualizationForm.validation.required");
		return;
	}
	if (selectedQueries.value.length === 0 || selectedVisualizations.value.length === 0) {
		formError.value = t("VisualizationForm.validation.required");
		return;
	}

	const settings = parseJsonArray(settingsText.value);
	if (!settings) {
		formError.value = t("VisualizationForm.validation.invalidJsonArray");
		return;
	}
	const data = parseJsonArray(dataText.value);
	if (!data) {
		formError.value = t("VisualizationForm.validation.invalidJsonArray");
		return;
	}

	isSaving.value = true;
	try {
		const created = await $fetch<{ _id: string }>("/api/visualization", {
			method: "POST",
			body: {
				name: name.value.trim(),
				queries: selectedQueries.value,
				visualizations: selectedVisualizations.value,
				settings,
				data,
			},
		});
		await navigateTo(localeRoute({ path: `/visualization/${created._id}` }));
	} finally {
		isSaving.value = false;
	}
}

function cancel() {
	navigateTo(localeRoute({ path: "/visualizations" }));
}
</script>

<template>
	<MainContent class="w-full min-w-0">
		<FetchErrorAlert
			v-if="queriesError"
			class="my-3"
			:pending="queriesPending"
			:retry="retryQueries"
		/>
		<div class="my-10 flex flex-wrap items-center justify-between gap-3">
			<div class="flex items-center gap-3">
				<div class="flex size-16 items-center justify-center rounded-full border bg-muted/40">
					<LucideIcon class="size-8 text-foreground" name="ChartColumn" :stroke-width="2" />
				</div>
				<PageTitle>{{ t("VisualizationsPage.newTitle") }}</PageTitle>
			</div>
			<div class="inline-flex items-center gap-1 rounded-md border bg-muted/40 p-1">
				<Button :disabled="isSaving" :form="formId" size="sm" type="submit" variant="ghost">
					<LucideIcon class="mr-1 size-4" name="Save" :stroke-width="2" />
					{{ t("Actions.create") }}
				</Button>
				<Button :disabled="isSaving" size="sm" type="button" variant="ghost" @click="cancel">
					<LucideIcon class="mr-1 size-4" name="X" :stroke-width="2" />
					{{ t("Actions.cancel") }}
				</Button>
			</div>
		</div>
		<form :id="formId" class="flex flex-col gap-6" @submit.prevent="save">
			<div class="grid gap-2">
				<label class="text-sm font-medium" for="viz-name">
					{{ t("VisualizationForm.labels.name") }}
				</label>
				<Input id="viz-name" v-model="name" :disabled="isSaving" type="text" />
			</div>

			<div class="grid gap-2">
				<p class="text-sm font-medium">{{ t("VisualizationForm.labels.queries") }}</p>
				<div class="space-y-2 rounded-md border p-3">
					<Carousel class="w-full" :opts="{ align: 'start' }">
						<CarouselContent>
							<CarouselItem v-for="query in selectedQueryItems" :key="query._id" class="basis-auto">
								<Card class="flex h-full w-[350px] flex-col overflow-hidden">
									<CardHeader
										class="flex flex-row items-start justify-between gap-2 border-b bg-primary text-primary-foreground"
									>
										<div class="min-w-0">
											<CardDescription class="truncate font-semibold text-primary-foreground/80">
												{{ query.corpus }}
											</CardDescription>
											<TruncatedCardTitle :title="query.name" />
										</div>
										<TooltipProvider :delay-duration="150">
											<Tooltip>
												<TooltipTrigger as-child>
													<Button
														:aria-label="t('VisualizationForm.actions.removeQuery')"
														class="shrink-0 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
														size="sm"
														type="button"
														variant="ghost"
														@click="removeQuery(query._id)"
													>
														<LucideIcon class="size-4" name="X" :stroke-width="2" />
													</Button>
												</TooltipTrigger>
												<TooltipContent>{{
													t("VisualizationForm.actions.removeQuery")
												}}</TooltipContent>
											</Tooltip>
										</TooltipProvider>
									</CardHeader>
									<CardContent class="flex-1 pt-4">
										<dl class="grid grid-cols-1 gap-2">
											<CardProperty :label="t('QueryCard.type')">{{ query.type }}</CardProperty>
											<CardProperty :label="t('QueryCard.input')">{{
												query.userInput
											}}</CardProperty>
										</dl>
									</CardContent>
								</Card>
							</CarouselItem>
							<CarouselItem class="basis-auto">
								<Card class="flex h-full w-[350px] flex-col">
									<CardHeader>
										<CardDescription>{{ t("VisualizationForm.actions.addQuery") }}</CardDescription>
										<CardTitle class="text-2xl font-black tracking-normal">—</CardTitle>
									</CardHeader>
									<CardFooter class="mt-auto">
										<Button type="button" variant="ghost" @click="openDialog">
											<LucideIcon class="mr-1 size-4" name="Plus" :stroke-width="2" />
											{{ t("VisualizationForm.actions.addQuery") }}
										</Button>
									</CardFooter>
								</Card>
							</CarouselItem>
						</CarouselContent>
						<CarouselPrevious />
						<CarouselNext />
					</Carousel>
					<Dialog v-model:open="dialogOpen">
						<DialogContent>
							<DialogHeader>
								<DialogTitle>{{ t("VisualizationForm.actions.addQuery") }}</DialogTitle>
								<DialogDescription>{{
									t("VisualizationForm.messages.selectQueries")
								}}</DialogDescription>
							</DialogHeader>
							<div class="max-h-64 space-y-2 overflow-auto">
								<div v-if="availableQueryItems.length === 0" class="text-sm text-muted-foreground">
									{{ t("VisualizationForm.messages.noQueries") }}
								</div>
								<div
									v-for="query in queriesList"
									:key="query._id"
									class="flex cursor-pointer items-center gap-2"
									role="button"
									tabindex="0"
									@click="toggleTempSelectedRow(query._id)"
									@keydown.enter.prevent="toggleTempSelectedRow(query._id)"
									@keydown.space.prevent="toggleTempSelectedRow(query._id)"
								>
									<Checkbox
										:model-value="tempSelectedQueries.includes(query._id)"
										@click.stop
										@update:model-value="toggleTempSelected(query._id, $event)"
									/>
									<span class="text-sm">{{ query.name }}</span>
								</div>
							</div>
							<DialogFooter>
								<Button type="button" variant="outline" @click="dialogOpen = false">
									{{ t("Actions.cancel") }}
								</Button>
								<Button type="button" @click="applySelection">{{ t("Actions.save") }}</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>
				</div>
			</div>

			<div class="grid gap-2">
				<p class="text-sm font-medium">{{ t("VisualizationForm.labels.visualizations") }}</p>
				<div class="grid gap-3 md:grid-cols-2">
					<VisualizationTypeSelector
						:model-value="selectedVisualizations"
						@toggle="toggleVisualizationSelection"
					/>
					<div
						v-if="metadataMappingEditorEnabled && editableMetadataSemantics.length > 0"
						class="grid gap-3"
					>
						<VisualizationCorpusMetadataMappingEditor
							v-for="semantic in editableMetadataSemantics"
							:key="semantic"
							:queries="corpusQueries"
							:semantic="semantic"
							@updated="refreshTemporalMappings"
						/>
					</div>
				</div>
			</div>

			<input id="viz-settings" :value="settingsText" type="hidden" />
			<input id="viz-data" v-model="dataText" type="hidden" />

			<p v-if="formError" class="text-sm text-destructive" role="alert">
				{{ formError }}
			</p>
		</form>

		<DataDisplayTemporalFrequencyDistribution
			v-if="selectedVisualizations.includes(temporalFrequencyDistributionType)"
			class="mt-6"
			:metadata-mappings="temporalMetadataMappings"
			:mappings-status="temporalMappingsStatus"
			:queries="corpusQueries"
			:settings="getSettings(temporalFrequencyDistributionType)"
			@update:settings="updateVisualizationSettings(temporalFrequencyDistributionType, $event)"
		/>
		<DataDisplayCollocations
			v-if="selectedVisualizations.includes('data-display-collocations')"
			class="mt-6"
			:queries="corpusQueries"
			:settings="getSettings('data-display-collocations')"
			@update:settings="updateVisualizationSettings('data-display-collocations', $event)"
		/>
		<DataDisplayMediaSource
			v-if="selectedVisualizations.includes('data-display-media-source')"
			class="mt-6"
			:queries="corpusQueries"
			:settings="getSettings('data-display-media-source')"
			@update:settings="updateVisualizationSettings('data-display-media-source', $event)"
		/>
		<DataDisplayMediaType
			v-if="selectedVisualizations.includes('data-display-media-type')"
			class="mt-6"
			:queries="corpusQueries"
			:settings="getSettings('data-display-media-type')"
			@update:settings="updateVisualizationSettings('data-display-media-type', $event)"
		/>
		<DataDisplayRegionalFrequencies
			v-if="selectedVisualizations.includes('data-display-regional-frequencies')"
			class="mt-6"
			:queries="corpusQueries"
			:settings="getSettings('data-display-regional-frequencies')"
			@update:settings="updateVisualizationSettings('data-display-regional-frequencies', $event)"
		/>
		<DataDisplayWordFormFrequencies
			v-if="selectedVisualizations.includes('data-display-word-form-frequencies')"
			class="mt-6"
			:queries="corpusQueries"
			:settings="getSettings('data-display-word-form-frequencies')"
			@update:settings="updateVisualizationSettings('data-display-word-form-frequencies', $event)"
		/>
	</MainContent>
</template>
