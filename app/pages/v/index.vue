<script setup lang="ts">
import { visualizationDefinitions } from "@/lib/visualization-types";

definePageMeta({ layout: "full-page" });

const t = useTranslations();
const locale = useLocale();
usePageMetadata({ title: t("PublishedPanelsPage.title") });

const {
	data: panels,
	error,
	pending,
	refresh,
} = await useFetch("/api/public-panels", {
	default: () => [],
});
const dateFormat = computed(
	() =>
		new Intl.DateTimeFormat(locale.value, {
			dateStyle: "medium",
			timeZone: "UTC",
		}),
);
</script>

<template>
	<MainContent class="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
		<header class="mb-8 grid gap-3 border-b pb-6">
			<div class="flex flex-wrap items-center justify-between gap-4">
				<PageTitle>{{ t("PublishedPanelsPage.title") }}</PageTitle>
				<LocaleSwitcher />
			</div>
			<p class="text-muted-foreground">{{ t("PublicPanelsPage.description") }}</p>
		</header>

		<FetchErrorAlert v-if="error" :pending="pending" :retry="() => refresh()" />
		<p v-else-if="pending" role="status" class="text-muted-foreground">
			{{ t("PublicPanelsPage.loading") }}
		</p>
		<p
			v-else-if="panels.length === 0"
			class="rounded-lg border bg-muted/20 p-6 text-muted-foreground"
		>
			{{ t("PublicPanelsPage.empty") }}
		</p>

		<ul v-else class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
			<li v-for="panel in panels" :key="panel.uid" class="min-w-0">
				<NuxtLinkLocale
					:to="{ path: `/v/${panel.uid}` }"
					class="group flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<div class="relative aspect-video overflow-hidden border-b bg-muted/40">
						<img
							v-if="panel.visualizations[0]"
							:src="`/assets/images/visualization-previews/${panel.visualizations[0]}.webp`"
							alt=""
							loading="lazy"
							class="size-full object-cover object-top"
						/>
						<div v-else class="grid size-full place-items-center text-muted-foreground">
							<LucideIcon name="PanelsTopLeft" class="size-10" aria-hidden="true" />
						</div>
					</div>
					<div class="flex flex-1 flex-col gap-3 p-5">
						<div class="flex items-start justify-between gap-3">
							<h2
								class="min-w-0 text-lg leading-snug font-semibold wrap-break-word group-hover:underline"
							>
								{{ panel.title }}
							</h2>
							<LucideIcon
								name="ArrowUpRight"
								class="size-5 shrink-0 text-muted-foreground"
								aria-hidden="true"
							/>
						</div>
						<p
							v-if="panel.queryNames?.length"
							class="text-sm wrap-break-word text-muted-foreground"
						>
							{{ panel.queryNames.join(", ") }}
						</p>
						<p
							v-if="panel.description"
							class="line-clamp-3 text-sm wrap-break-word text-muted-foreground"
						>
							{{ panel.description }}
						</p>
						<div v-if="panel.visualizations.length" class="flex flex-wrap gap-1.5">
							<span
								v-for="type in panel.visualizations"
								:key="type"
								class="rounded bg-muted px-2 py-1 text-xs"
							>
								{{ t(visualizationDefinitions[type].searchKey) }}
							</span>
						</div>
						<p class="mt-auto pt-2 text-sm text-muted-foreground">
							{{
								t("PublishedVisualizationPage.publishedBy", {
									username: panel.publisherUsername,
									date: dateFormat.format(new Date(panel.publishedAt)),
								})
							}}
						</p>
					</div>
				</NuxtLinkLocale>
			</li>
		</ul>
	</MainContent>
</template>
