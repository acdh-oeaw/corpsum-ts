<script setup lang="ts">
const t = useTranslations();
</script>

<template>
	<aside class="border bg-muted p-4 text-sm md:hidden" :aria-label="t('SmallScreenNotice.title')">
		<p class="font-semibold">{{ t("SmallScreenNotice.title") }}</p>
		<p class="mt-1 text-pretty">{{ t("SmallScreenNotice.description") }}</p>
		<NuxtLinkLocale
			:to="{ name: 'v' }"
			class="mt-3 inline-block font-medium underline underline-offset-4"
		>
			{{ t("PublicPanelsPage.browse") }}
		</NuxtLinkLocale>
	</aside>
</template>
