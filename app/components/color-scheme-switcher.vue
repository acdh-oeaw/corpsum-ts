<script lang="ts" setup>
import { colorSchemes } from "@/config/colorSchemes.config";

const colorMode = useColorMode();
const t = useTranslations();

const currentColorScheme = computed(() => {
	return (
		colorSchemes.find((colorScheme) => colorScheme.name === colorMode.preference) ?? colorSchemes[0]
	);
});
</script>

<template>
	<ClientOnly>
		<Select v-model="colorMode.preference">
			<SelectTrigger :aria-label="t('ColorSchemeToggle.change-color-scheme')" class="w-16">
				<!--
					Not using `SelectValue`, because it renders the selected item's text label, and the
					trigger should only show the icon.
				-->
				<LucideIcon
					aria-hidden="true"
					:name="currentColorScheme.icon"
					:size="20"
					:stroke-width="2"
				/>
				<span class="sr-only">
					{{ t(`ColorSchemeToggle.color-schemes.${currentColorScheme.name}`) }}
				</span>
			</SelectTrigger>
			<SelectContent align="end">
				<SelectGroup>
					<SelectItem
						v-for="colorScheme of colorSchemes"
						:key="colorScheme.name"
						:value="colorScheme.name"
					>
						<span class="flex items-center gap-2">
							<LucideIcon
								aria-hidden="true"
								:name="colorScheme.icon"
								:size="16"
								:stroke-width="2"
							/>
							<span>{{ t(`ColorSchemeToggle.color-schemes.${colorScheme.name}`) }}</span>
						</span>
					</SelectItem>
				</SelectGroup>
			</SelectContent>
		</Select>
	</ClientOnly>
</template>
