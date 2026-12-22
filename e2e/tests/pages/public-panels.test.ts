import { expect, test } from "@playwright/test";

import { signedOut } from "~/e2e/lib/auth-state";
import { waitForHydration } from "~/e2e/lib/hydration";

test.describe("public panel overview", () => {
	test.use({ storageState: signedOut });

	test("visitors can browse tiles and open a published panel without signing in", async ({
		page,
	}) => {
		const panel = {
			uid: "d996769c-db6e-4e16-a4cf-6cdc529997d4",
			title: "Word forms in the press",
			description: "A frequency analysis of newspaper articles.",
			publisherUsername: "researcher",
			queryNames: ["News articles about transport"],
			publishedAt: "2026-03-05T00:00:00.000Z",
			visualizations: ["data-display-word-form-frequencies"],
		};
		await page.route("**/api/public-panels", (route) => route.fulfill({ json: [panel] }));
		await page.route(`**/api/published-visualization/${panel.uid}`, (route) =>
			route.fulfill({
				json: {
					...panel,
					queries: [
						{
							sourceQueryId: "query-1",
							name: "News articles about transport",
							corpus: "demo",
							subCorpus: "",
							type: "wordrow",
							userInput: "transport",
						},
					],
					visualizations: [],
					panels: [],
					isPublic: true,
				},
			}),
		);
		await page.goto("/en/login");
		await waitForHydration(page);
		await page.getByRole("link", { name: "Browse published panels" }).click();

		await expect(page).toHaveURL(/\/en\/v$/u);
		await expect(page.getByRole("heading", { name: "Published panels" })).toBeVisible();
		const tile = page.getByRole("link", { name: /Word forms in the press/u });
		await expect(tile).toContainText(panel.description);
		await expect(tile).toContainText("News articles about transport");
		await expect(tile).toContainText("Word form frequencies");
		await tile.click();

		await expect(page).toHaveURL(`/en/v/${panel.uid}`);
		await expect(page.getByRole("heading", { name: panel.title })).toBeVisible();
		await expect(page.getByRole("cell", { name: "News articles about transport" })).toBeVisible();
	});
});
