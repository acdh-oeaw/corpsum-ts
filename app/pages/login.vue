<script lang="ts" setup>
import { defaultLocale, isValidLocale } from "@/config/i18n.config";
import { cn } from "@/utils/shadcn";

definePageMeta({
	title: "LoginPage.meta.title",
	layout: "full-page",
});

const t = useTranslations();

const route = useRoute();

const auth = useAuth();
const username = ref("");
const password = ref("");
const isLoading = ref(false);
const statusMessage = ref(route.query.error === "sso" ? t("LoginPage.errors.sso") : "");
const pageLocale = computed(() => {
	const locale = route.path.split("/")[1] ?? "";
	return isValidLocale(locale) ? locale : defaultLocale;
});
const homePath = computed(() => `/${pageLocale.value}`);
const signupPath = computed(() => `/${pageLocale.value}/signup`);
const githubLoginUrl = computed(() => {
	const params = new URLSearchParams({
		redirect: homePath.value,
		errorRedirect: `/${pageLocale.value}/login`,
	});
	return `/api/auth/sso/github?${params.toString()}`;
});

async function submitAuth() {
	isLoading.value = true;
	statusMessage.value = "";

	const success = await auth.login(username.value, password.value);

	if (!success) {
		isLoading.value = false;
		statusMessage.value = t("WrongCredentials");
		return;
	}
	return await navigateTo(homePath.value);
}

// Before hydration, the browser would submit the form natively.
const isMounted = ref(false);
onMounted(() => {
	isMounted.value = true;
});

onBeforeMount(async () => {
	if (route.query.mode === "signup") {
		const query = route.query.error === "sso" ? { error: "sso" } : undefined;
		await navigateTo({ path: signupPath.value, query });
		return;
	}
	if (auth.isLoggedIn()) await navigateTo(homePath.value);
});
</script>

<template>
	<MainContent
		class="grid min-h-dvh w-full min-w-0 grid-cols-1 grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1"
	>
		<div class="bg-zinc-900 p-6 text-white lg:p-10 dark:border-r">
			<div class="text-4xl font-bold lg:text-7xl">CorpSum</div>
		</div>
		<div class="flex min-w-0 flex-col p-4">
			<div class="flex justify-end">
				<LocaleSwitcher />
				<ColorSchemeSwitcher />
			</div>
			<div
				:class="cn('mx-auto flex w-full max-w-96 flex-1 flex-col gap-6 py-6', $attrs.class ?? '')"
			>
				<SmallScreenNotice />
				<form class="my-auto" method="post" @submit.prevent="submitAuth">
					<div class="grid gap-3">
						<div class="grid gap-1">
							<Label for="username">{{ t("username") }}</Label>
							<Input
								id="username"
								v-model="username"
								autocomplete="username"
								:disabled="isLoading"
								name="username"
								spellcheck="false"
								type="text"
							/>
						</div>
						<div class="grid gap-1">
							<Label for="password">{{ t("password") }}</Label>
							<Input
								id="password"
								v-model="password"
								autocomplete="current-password"
								:disabled="isLoading"
								name="password"
								type="password"
							/>
						</div>
						<p v-if="statusMessage" class="text-sm text-destructive" role="alert">
							{{ statusMessage }}
						</p>
						<Button :disabled="isLoading || !isMounted" type="submit" variant="outline">
							{{ t("login") }}
						</Button>
						<div class="flex items-center justify-center gap-1 text-sm text-muted-foreground">
							<span>{{ t("LoginPage.prompts.noAccount") }}</span>
							<Button as-child class="px-1" type="button" variant="link">
								<NuxtLink :to="signupPath">
									{{ t("LoginPage.actions.createAccount") }}
								</NuxtLink>
							</Button>
						</div>
						<div class="text-center max-md:hidden">
							<NuxtLinkLocale
								:to="{ name: 'v' }"
								class="w-fit text-sm underline underline-offset-4"
							>
								{{ t("PublicPanelsPage.browse") }}
							</NuxtLinkLocale>
						</div>
						<div class="flex items-center gap-3 py-2 text-xs text-muted-foreground">
							<div class="h-px flex-1 bg-border" />
							<span>{{ t("LoginPage.or") }}</span>
							<div class="h-px flex-1 bg-border" />
						</div>
						<Button as-child :disabled="isLoading" variant="outline">
							<a :href="githubLoginUrl">
								<Icon class="mr-1 size-4" name="simple-icons:github" />
								{{ t("LoginPage.actions.continueWithGithub") }}
							</a>
						</Button>
					</div>
				</form>
			</div>
		</div>
	</MainContent>
</template>
