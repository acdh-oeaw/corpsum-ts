<script setup lang="ts">
import { toast, Toaster } from "vue-sonner";

import type { PopulatedNoskeDocument } from "~/server/api/noskeinstances.get.ts";

const t = useTranslations();
const localePath = useLocalePath();
const pendingInstanceLookups = new Set<string>();

async function showCredentialRejectionToast(event: Event) {
	const instanceId = (event as CustomEvent<string>).detail;
	if (pendingInstanceLookups.has(instanceId)) return;
	pendingInstanceLookups.add(instanceId);
	try {
		const instance = await $fetch<PopulatedNoskeDocument>(
			`/api/noskeinstances/${instanceId}`,
		).catch(() => null);
		toast.error(
			instance
				? t("CredentialsPage.messages.expiredForInstance", { instance: instance.name })
				: t("CredentialsPage.messages.expired"),
			{
				id: `noske-credential-${instanceId}`,
				action: {
					label: t("Actions.credentials"),
					onClick: () => void navigateTo(localePath({ path: "/credentials" })),
				},
			},
		);
	} finally {
		pendingInstanceLookups.delete(instanceId);
	}
}

onMounted(() =>
	window.addEventListener(noskeCredentialRejectedEvent, showCredentialRejectionToast),
);
onUnmounted(() =>
	window.removeEventListener(noskeCredentialRejectedEvent, showCredentialRejectionToast),
);
</script>

<template>
	<Toaster close-button />
</template>
