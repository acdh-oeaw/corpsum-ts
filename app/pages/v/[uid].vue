<script setup lang="ts">
import type {
	PublishedVisualizationResponse,
	PublishedVisualizationTombstoneResponse,
} from "~/server/utils/published-visualization-response";

definePageMeta({
	key: (route) => route.path,
	layout: "full-page",
});

useHead({
	meta: [{ name: "robots", content: "noindex" }],
});

const route = useRoute();
const t = useTranslations();
const locale = useLocale();
const dateFormat = computed(
	() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeZone: "UTC" }),
);
const uid = computed(() => {
	const value = route.params.uid;
	return Array.isArray(value) ? value[0] : value;
});

const { data: snapshot, error: pageError } = await useFetch<
	PublishedVisualizationResponse | PublishedVisualizationTombstoneResponse
>(() => `/api/published-visualization/${uid.value}`);
if (pageError.value)
	throw createError({ statusCode: pageError.value.statusCode ?? 500, fatal: true });

const isTombstone = computed(() => snapshot.value && "tombstone" in snapshot.value);
const publicSnapshot = computed(() => {
	const value = snapshot.value;
	if (!value || "tombstone" in value) return null;
	return value;
});
</script>

<template>
	<MainContent class="w-full min-w-0 px-4 py-8 sm:px-8 sm:py-12">
		<div class="mb-6">
			<NuxtLinkLocale :to="{ name: 'v' }" class="w-fit text-sm underline underline-offset-4">
				{{ t("PublicPanelsPage.browse") }}
			</NuxtLinkLocale>
		</div>
		<div v-if="isTombstone" class="mx-auto grid max-w-3xl gap-3">
			<PageTitle>{{ snapshot?.title ?? t("PublishedVisualizationPage.unavailable") }}</PageTitle>
			<p class="text-muted-foreground">
				{{ t("PublishedVisualizationPage.noLongerAvailable") }}
			</p>
		</div>

		<div v-else-if="publicSnapshot" class="grid grid-cols-1 gap-8">
			<header class="grid gap-3 wrap-anywhere">
				<PageTitle>{{ publicSnapshot.title }}</PageTitle>
				<p
					v-if="publicSnapshot.description"
					class="max-w-3xl whitespace-pre-line text-muted-foreground"
				>
					{{ publicSnapshot.description }}
				</p>
				<p class="text-sm text-muted-foreground">
					{{
						t("PublishedVisualizationPage.publishedBy", {
							username: publicSnapshot.publisherUsername,
							date: dateFormat.format(new Date(publicSnapshot.publishedAt)),
						})
					}}
				</p>
			</header>

			<section class="grid grid-cols-1 gap-3">
				<h2 class="text-lg font-semibold">{{ t("QueriesPage.title") }}</h2>
				<div class="overflow-x-auto rounded-md border">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-b bg-muted/40 text-left">
								<th class="px-3 py-2">{{ t("QueriesPage.table.name") }}</th>
								<th class="px-3 py-2">{{ t("QueryCard.corpus") }}</th>
								<th class="px-3 py-2">{{ t("QueryCard.subCorpus") }}</th>
								<th class="px-3 py-2">{{ t("QueryCard.type") }}</th>
								<th class="px-3 py-2">{{ t("QueryCard.input") }}</th>
							</tr>
						</thead>
						<tbody>
							<tr
								v-for="query in publicSnapshot.queries"
								:key="query.sourceQueryId"
								class="border-b"
							>
								<td class="px-3 py-2">{{ query.name?.trim() || "—" }}</td>
								<td class="px-3 py-2">{{ query.corpus }}</td>
								<td class="px-3 py-2">{{ query.subCorpus }}</td>
								<td class="px-3 py-2">{{ query.type }}</td>
								<td class="px-3 py-2">{{ query.userInput }}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</section>

			<PublishedVisualizationRenderer :snapshot="publicSnapshot" />
		</div>
	</MainContent>
</template>
