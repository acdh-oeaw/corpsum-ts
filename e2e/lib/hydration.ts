import type { Page } from "@playwright/test";

/** Clicks have no effect, or trigger a full page load, before the page is hydrated. */
export async function waitForHydration(page: Page) {
	await page.waitForFunction(() => {
		const { useNuxtApp } = window as { useNuxtApp?: () => { isHydrating?: boolean } };
		return useNuxtApp?.().isHydrating === false;
	});
}
