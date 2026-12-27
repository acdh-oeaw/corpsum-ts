<script setup lang="ts">
import { createCopiedQueryName, queryCopyNameKey } from "@/utils/query-copy";
import type { QueryListItem } from "~/server/api/queries.get.ts";

const auth = useAuth();
const t = useTranslations();
const locale = useLocale();

const props = defineProps<{
	query: QueryListItem;
}>();
const emit = defineEmits<{
	(event: "deleted"): void;
}>();

const query = toRefs(props).query;
const isDeleting = ref(false);
const ownerNames = computed(() =>
	query.value.owner
		.map((owner) => owner.username || owner._id)
		.filter((ownerName) => ownerName.length > 0),
);
const isOwner = computed(() => query.value.owner.some((owner) => owner.username === auth.username));
const setDeleting = (value: boolean) => {
	isDeleting.value = value;
};
const copyQueryParams = computed(() => ({
	name: createCopiedQueryName(
		query.value.name,
		t(queryCopyNameKey, { name: query.value.name }),
		locale.value,
	),
	noske: query.value.noske,
	corpus: query.value.corpus,
	subCorpus: query.value.subCorpus,
	type: query.value.type,
	userInput: query.value.userInput,
	facettingValues: JSON.stringify(query.value.facettingValues ?? {}),
}));

async function deleteQuery() {
	if (!isOwner.value || isDeleting.value) return;
	setDeleting(true);
	try {
		await $fetch(`/api/query/${query.value._id}`, { method: "DELETE" });
		emit("deleted");
	} finally {
		setDeleting(false);
	}
}
</script>

<template>
	<Card class="flex h-full w-[350px] flex-col overflow-hidden">
		<CardHeader class="border-b bg-primary text-primary-foreground">
			<TruncatedCardTitle :title="query.name" />
			<CardDescription class="truncate font-semibold text-primary-foreground/80">
				{{ t("QueryCard.owner") }}: {{ ownerNames.join(", ") || "—" }}
			</CardDescription>
		</CardHeader>
		<CardContent class="flex-1 pt-4">
			<dl class="grid grid-cols-1 gap-2">
				<CardProperty :label="t('QueryCard.type')">
					{{ query.type }}
				</CardProperty>
				<CardProperty v-if="query.subCorpus.trim()" :label="t('QueryCard.subCorpus')">
					{{ query.subCorpus }}
				</CardProperty>
				<CardProperty :label="t('QueryCard.corpus')">
					{{ query.corpus }}
				</CardProperty>
				<CardProperty :label="t('QueryCard.input')">
					{{ query.userInput }}
				</CardProperty>
				<CardProperty :label="t('Common.updatedAt')">
					<QueryUpdatedDate :updated-at="query.updatedAt" />
				</CardProperty>
			</dl>
		</CardContent>
		<CardFooter class="mt-auto w-full border-t bg-muted/20 p-3">
			<TooltipProvider :delay-duration="150">
				<div class="flex w-full flex-nowrap items-center gap-1 rounded-md border bg-muted/40 p-1">
					<Tooltip>
						<TooltipTrigger as-child>
							<Button
								:aria-label="t('Actions.edit')"
								v-if="isOwner"
								as-child
								class="flex-1"
								size="sm"
								variant="ghost"
							>
								<NuxtLinkLocale :href="{ path: `/query/edit/${query._id}` }">
									<LucideIcon class="size-4" name="Pencil" :stroke-width="2" />
								</NuxtLinkLocale>
							</Button>
							<Button
								:aria-label="t('Actions.edit')"
								v-else
								class="flex-1"
								disabled
								size="sm"
								type="button"
								variant="ghost"
							>
								<LucideIcon class="size-4" name="Pencil" :stroke-width="2" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>{{ t("Actions.edit") }}</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger as-child>
							<Button
								:aria-label="t('Actions.copy')"
								as-child
								class="flex-1"
								size="sm"
								variant="ghost"
							>
								<NuxtLinkLocale :href="{ path: '/query/edit/new', query: copyQueryParams }">
									<LucideIcon class="size-4" name="Copy" :stroke-width="2" />
								</NuxtLinkLocale>
							</Button>
						</TooltipTrigger>
						<TooltipContent>{{ t("Actions.copy") }}</TooltipContent>
					</Tooltip>
					<AlertDialog>
						<Tooltip>
							<TooltipTrigger as-child>
								<AlertDialogTrigger as-child>
									<Button
										:aria-label="t('Actions.delete')"
										class="flex-1 text-destructive hover:text-destructive"
										:disabled="!isOwner || isDeleting"
										size="sm"
										variant="ghost"
									>
										<LucideIcon class="size-4" name="Trash2" :stroke-width="2" />
									</Button>
								</AlertDialogTrigger>
							</TooltipTrigger>
							<TooltipContent>{{ t("Actions.delete") }}</TooltipContent>
						</Tooltip>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>{{ t("Dialogs.deleteQueryTitle") }}</AlertDialogTitle>
								<AlertDialogDescription>
									{{ t("Dialogs.deleteQueryDescription", { name: query.name }) }}
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>{{ t("Actions.cancel") }}</AlertDialogCancel>
								<AlertDialogAction
									variant="destructive"
									:disabled="isDeleting"
									@click="deleteQuery"
								>
									{{ t("Actions.delete") }}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
					<Tooltip>
						<TooltipTrigger as-child>
							<Button
								:aria-label="t('Actions.view')"
								as-child
								class="flex-1"
								size="sm"
								variant="ghost"
							>
								<NuxtLinkLocale :href="{ path: `/query/${query._id}` }">
									<LucideIcon class="size-4" name="Eye" :stroke-width="2" />
								</NuxtLinkLocale>
							</Button>
						</TooltipTrigger>
						<TooltipContent>{{ t("Actions.view") }}</TooltipContent>
					</Tooltip>
				</div>
			</TooltipProvider>
		</CardFooter>
	</Card>
</template>
