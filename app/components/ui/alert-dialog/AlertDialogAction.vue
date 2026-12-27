<script setup lang="ts">
import { reactiveOmit } from "@vueuse/core";
import { AlertDialogAction, type AlertDialogActionProps } from "reka-ui";
import type { HTMLAttributes } from "vue";

import { buttonVariants, type ButtonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const props = defineProps<
	AlertDialogActionProps & {
		class?: HTMLAttributes["class"];
		variant?: ButtonVariants["variant"];
	}
>();

const delegatedProps = reactiveOmit(props, "class", "variant");
</script>

<template>
	<AlertDialogAction v-bind="delegatedProps" :class="cn(buttonVariants({ variant }), props.class)">
		<slot />
	</AlertDialogAction>
</template>
