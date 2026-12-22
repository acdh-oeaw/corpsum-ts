<script setup lang="ts">
import type { HTMLAttributes } from "vue";

import { cn } from "@/lib/utils";

const props = defineProps<{
	class?: HTMLAttributes["class"];
}>();
</script>

<template>
	<!-- Pages render their own `main` landmark via `MainContent`. -->
	<div
		:class="
			cn(
				'relative flex w-full flex-1 flex-col bg-background',
				'md:peer-data-[variant=inset]:m-2 md:peer-data-[state=collapsed]:peer-data-[variant=inset]:ml-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow',
				props.class,
			)
		"
	>
		<slot />
	</div>
</template>
