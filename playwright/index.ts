import "@fontsource-variable/inter/standard.css";
import "@fontsource-variable/inter/standard-italic.css";
import "@/styles/index.css";

import { beforeMount } from "@playwright/experimental-ct-vue/hooks";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { computed, defineComponent, h, reactive, ref, watch, watchEffect } from "vue";
import type { PropType } from "vue";
import { createI18n, useI18n } from "vue-i18n";

import CorpsumDataTable from "@/components/corpsum-data-table.vue";
import KwicAttributeSelect from "@/components/kwic-attribute-select.vue";
import KwicDetailDialog from "@/components/kwic-detail-dialog.vue";
import KwicQueryDisplay from "@/components/kwic-query-display.vue";
import Button from "@/components/ui/button/Button.vue";
import Card from "@/components/ui/card/Card.vue";
import CardContent from "@/components/ui/card/CardContent.vue";
import CardDescription from "@/components/ui/card/CardDescription.vue";
import CardFooter from "@/components/ui/card/CardFooter.vue";
import CardHeader from "@/components/ui/card/CardHeader.vue";
import CardTitle from "@/components/ui/card/CardTitle.vue";
import Checkbox from "@/components/ui/checkbox/Checkbox.vue";
import Collapsible from "@/components/ui/collapsible/Collapsible.vue";
import CollapsibleContent from "@/components/ui/collapsible/CollapsibleContent.vue";
import Dialog from "@/components/ui/dialog/Dialog.vue";
import DialogContent from "@/components/ui/dialog/DialogContent.vue";
import DialogDescription from "@/components/ui/dialog/DialogDescription.vue";
import DialogFooter from "@/components/ui/dialog/DialogFooter.vue";
import DialogHeader from "@/components/ui/dialog/DialogHeader.vue";
import DialogTitle from "@/components/ui/dialog/DialogTitle.vue";
import DialogTrigger from "@/components/ui/dialog/DialogTrigger.vue";
import Input from "@/components/ui/input/Input.vue";
import Label from "@/components/ui/label/Label.vue";
import Popover from "@/components/ui/popover/Popover.vue";
import PopoverContent from "@/components/ui/popover/PopoverContent.vue";
import PopoverTrigger from "@/components/ui/popover/PopoverTrigger.vue";
import Select from "@/components/ui/select/Select.vue";
import SelectContent from "@/components/ui/select/SelectContent.vue";
import SelectItem from "@/components/ui/select/SelectItem.vue";
import SelectTrigger from "@/components/ui/select/SelectTrigger.vue";
import SelectValue from "@/components/ui/select/SelectValue.vue";
import Separator from "@/components/ui/separator/Separator.vue";
import Table from "@/components/ui/table/Table.vue";
import TableBody from "@/components/ui/table/TableBody.vue";
import TableCell from "@/components/ui/table/TableCell.vue";
import TableHead from "@/components/ui/table/TableHead.vue";
import TableHeader from "@/components/ui/table/TableHeader.vue";
import TableRow from "@/components/ui/table/TableRow.vue";
import Tabs from "@/components/ui/tabs/Tabs.vue";
import TabsContent from "@/components/ui/tabs/TabsContent.vue";
import TabsList from "@/components/ui/tabs/TabsList.vue";
import TabsTrigger from "@/components/ui/tabs/TabsTrigger.vue";
import Toolbar from "@/components/ui/toolbar/Toolbar.vue";
import ToolbarButton from "@/components/ui/toolbar/ToolbarButton.vue";
import ToolbarSeparator from "@/components/ui/toolbar/ToolbarSeparator.vue";
import ToolbarToggleGroup from "@/components/ui/toolbar/ToolbarToggleGroup.vue";
import ToolbarToggleItem from "@/components/ui/toolbar/ToolbarToggleItem.vue";
import Tooltip from "@/components/ui/tooltip/Tooltip.vue";
import TooltipContent from "@/components/ui/tooltip/TooltipContent.vue";
import TooltipProvider from "@/components/ui/tooltip/TooltipProvider.vue";
import TooltipTrigger from "@/components/ui/tooltip/TooltipTrigger.vue";
import { useAuth } from "@/composables/use-auth";
import { useCorpusQueryBuilder } from "@/composables/use-corpus-query-builder";
import { useLocale } from "@/composables/use-locale";
import {
	createNoskeCacheHeaders,
	recordNoskeCacheMetadataFromResponse,
} from "@/composables/use-noske-cache-metadata";
import { useNoskeCollxQueries } from "@/composables/use-noske-collx-queries";
import { useNoskeConcordanceQueries } from "@/composables/use-noske-concordance-queries";
import { useNoskeCorpusInfoQueries } from "@/composables/use-noske-corp-info-queries";
import { useNoskeFreqMlQueries } from "@/composables/use-noske-freqml-queries";
import { useTranslations } from "@/composables/use-translations";
import { categoryColors } from "@/utils/colors";
import { createNoskeClient } from "@/utils/create-noske-client";
import de from "~/i18n/messages/de.json";
import en from "~/i18n/messages/en.json";

interface HooksConfig {
	locale?: "de" | "en";
	authUser?: {
		accounttype?: string;
		email?: string;
		username: string;
	};
	visualizationPage?: {
		visualization: Record<string, unknown>;
		queries: Array<Record<string, unknown>>;
	};
}

const componentTestState = new Map<string, ReturnType<typeof ref>>();

function useComponentTestState<T>(key: string, init: () => T) {
	if (!componentTestState.has(key)) componentTestState.set(key, ref(init()));
	return componentTestState.get(key)!;
}

async function componentFetch<T>(url: string, options: Record<string, unknown> = {}): Promise<T> {
	const response = await fetch(url, {
		body: options.body === undefined ? undefined : JSON.stringify(options.body),
		headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
		method: String(options.method ?? "GET"),
	});
	const data = await response.json();
	if (!response.ok) throw Object.assign(new Error(response.statusText), { data });
	return data as T;
}

// Playwright CT runs plain Vite rather than Nuxt, so expose the auto-imports
// used by components under test.
Object.assign(globalThis, {
	$fetch: componentFetch,
	computed,
	createNoskeCacheHeaders,
	createNoskeClient,
	categoryColors,
	h,
	navigateTo: async (route: unknown) => route,
	reactive,
	ref,
	recordNoskeCacheMetadataFromResponse,
	useLocale,
	useI18n,
	useNoskeClient: () => ({ client: computed(() => null) }),
	useNoskeCollxQueries,
	useNoskeConcordanceQueries,
	useNoskeCorpusInfoQueries,
	useNoskeFreqMlQueries,
	useCorpusQueryBuilder,
	useAuth,
	useCorpusMetadataMappings: async () => ({ mappingsForQueries: ref([]) }),
	useLocaleRoute: () => (route: unknown) => route,
	useState: useComponentTestState,
	useTranslations,
	watch,
	watchEffect,
});

beforeMount<HooksConfig>(async ({ app, hooksConfig }) => {
	const locale = hooksConfig?.locale ?? "en";
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	componentTestState.set("auth:user", ref(hooksConfig?.authUser ?? null));
	Object.assign(globalThis, {
		__componentTestQueryClient: queryClient,
		$fetch: componentFetch,
		useCorpusMetadataMappings: async () => ({ mappingsForQueries: ref([]) }),
	});
	if (hooksConfig?.visualizationPage) {
		const fixture = hooksConfig.visualizationPage;
		const publishRequests: Array<{ url: string; options: Record<string, unknown> }> = [];
		Object.assign(globalThis, {
			__componentTestPublishRequests: publishRequests,
			$fetch: async (url: string, options: Record<string, unknown>) => {
				publishRequests.push({ url, options });
				return { uid: "published-uid" };
			},
			useCorpusMetadataMappings: async () => ({ mappingsForQueries: ref([]) }),
			useFetch: async (url: string | (() => string)) => {
				const resolved = typeof url === "function" ? url() : url;
				return {
					data: ref(resolved === "/api/queries" ? fixture.queries : fixture.visualization),
					error: ref(null),
				};
			},
			definePageMeta: () => {},
			useRoute: () => ({ params: { id: [String(fixture.visualization._id)] } }),
			useRuntimeConfig: () => ({ public: { appBaseUrl: "https://example.test" } }),
		});
	}
	app.use(
		createI18n({
			legacy: false,
			locale,
			messages: { de, en },
		}),
	);
	app.use(VueQueryPlugin, { queryClient });
	for (const [name, component] of Object.entries({
		Button,
		Card,
		CardContent,
		CardDescription,
		CardFooter,
		CardHeader,
		CardTitle,
		Checkbox,
		Collapsible,
		CollapsibleContent,
		CorpsumDataTable,
		Dialog,
		DialogContent,
		DialogDescription,
		DialogFooter,
		DialogHeader,
		DialogTitle,
		DialogTrigger,
		Input,
		KwicAttributeSelect,
		KwicDetailDialog,
		KwicQueryDisplay,
		Label,
		Popover,
		PopoverContent,
		PopoverTrigger,
		Select,
		SelectContent,
		SelectItem,
		SelectTrigger,
		SelectValue,
		Separator,
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow,
		Tabs,
		TabsContent,
		TabsList,
		TabsTrigger,
		Toolbar,
		ToolbarButton,
		ToolbarSeparator,
		ToolbarToggleGroup,
		ToolbarToggleItem,
		Tooltip,
		TooltipContent,
		TooltipProvider,
		TooltipTrigger,
	})) {
		app.component(name, component);
	}
	app.component(
		"Chart",
		defineComponent({
			props: {
				series: { type: Array, default: () => [] },
			},
			setup(props) {
				return () =>
					h("div", {
						"data-testid": "chart",
						"data-series": JSON.stringify(props.series),
					});
			},
		}),
	);
	app.component(
		"ClientOnly",
		defineComponent({
			setup(_, { slots }) {
				return () => slots.default?.();
			},
		}),
	);
	app.component(
		"CombinedMapChart",
		defineComponent({
			props: {
				mode: { type: String, required: true },
				queries: { type: Array as PropType<Array<CorpusQuery>>, required: true },
				resdata: { type: Array as PropType<Array<RegionalFrequency>>, required: true },
			},
			setup(props) {
				return () =>
					h("div", {
						"data-testid": "combined-map-chart",
						"data-mode": props.mode,
						"data-query-colors": JSON.stringify(props.queries.map((query) => query.color)),
						"data-regional-frequencies": JSON.stringify(props.resdata),
					});
			},
		}),
	);
	app.component(
		"QueryDisplay",
		defineComponent({
			props: {
				loading: { type: Boolean, default: false },
				query: { type: Object as PropType<CorpusQuery>, required: true },
				queryKey: { type: Array as PropType<ReadonlyArray<unknown>>, default: undefined },
			},
			setup(props) {
				return () =>
					h(
						"div",
						{
							"data-testid": "query-display",
							"data-loading": String(props.loading),
							"data-query": JSON.stringify(props.query),
							"data-query-key": JSON.stringify(props.queryKey),
						},
						"Query display",
					);
			},
		}),
	);
	app.component(
		"DataDisplaySourceTable",
		defineComponent({
			props: {
				data: { type: Array, required: true },
				loading: { type: Array as PropType<Array<boolean>>, required: true },
				queries: { type: Array as PropType<Array<CorpusQuery>>, required: true },
			},
			setup(props) {
				return () =>
					h("div", {
						"data-testid": "source-table",
						"data-loading": JSON.stringify(props.loading),
						"data-queries": JSON.stringify(props.queries),
						"data-source-data": JSON.stringify(props.data),
					});
			},
		}),
	);
	app.component(
		"MapChart",
		defineComponent({
			props: {
				mode: { type: String, required: true },
				query: { type: Object as PropType<CorpusQuery>, required: true },
				resdata: { type: Array as PropType<Array<RegionalFreqData>>, required: true },
			},
			setup(props) {
				return () =>
					h("div", {
						"data-testid": "map-chart",
						"data-mode": props.mode,
						"data-query": JSON.stringify(props.query),
						"data-regional-frequency": JSON.stringify(props.resdata),
					});
			},
		}),
	);
	app.component(
		"MediaStackedBarChart",
		defineComponent({
			props: {
				chartMode: { type: String, required: true },
				mode: { type: String, required: true },
				queries: { type: Array as PropType<Array<CorpusQuery>>, required: true },
				sourceDistributions: {
					type: Array as PropType<Array<Array<IsourceDistribution>>>,
					required: true,
				},
			},
			setup(props) {
				return () =>
					h("div", {
						"data-testid": "media-stacked-bar-chart",
						"data-chart-mode": props.chartMode,
						"data-mode": props.mode,
						"data-query-colors": JSON.stringify(props.queries.map((query) => query.color)),
						"data-source-distributions": JSON.stringify(props.sourceDistributions),
					});
			},
		}),
	);
	app.component(
		"WordCloudGraph",
		defineComponent({
			props: {
				color: { type: String, required: true },
				queryLabel: { type: String, required: true },
				title: { type: String, required: true },
				words: { type: Array, required: true },
			},
			setup(props) {
				return () =>
					h("div", {
						"data-testid": "word-cloud",
						"data-color": props.color,
						"data-query-label": props.queryLabel,
						"data-title": props.title,
						"data-words": JSON.stringify(props.words),
					});
			},
		}),
	);
	app.provide("disablePortal", true);
});
