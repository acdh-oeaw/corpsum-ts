import { createUrl } from "@acdh-oeaw/lib";
import { expect, test as setup } from "@playwright/test";

import { authStatePath } from "~/e2e/lib/auth-state";

if (process.env.NUXT_PUBLIC_MATOMO_BASE_URL) {
	const baseUrl = String(
		createUrl({ baseUrl: process.env.NUXT_PUBLIC_MATOMO_BASE_URL, pathname: "/**" }),
	);

	setup.beforeEach("should block requests to analytics service", async ({ context }) => {
		await context.route(baseUrl, (route) => {
			return route.fulfill({ status: 204, body: "" });
		});
	});
}

setup("should sign in test user", async ({ request }) => {
	const username = "e2e-user";
	const password = "E2e-password-1!";

	const registered = await request.post("/api/auth/register", {
		data: {
			username,
			email: "e2e-user@example.com",
			password,
			passwordConfirmation: password,
		},
	});
	if (!registered.ok()) {
		expect(registered.status()).toBe(409);
		const loggedIn = await request.post("/api/auth/login", { data: { username, password } });
		expect(loggedIn.ok()).toBe(true);
	}

	await request.storageState({ path: authStatePath });
});
