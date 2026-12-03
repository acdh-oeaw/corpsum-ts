import { expect, test } from "@playwright/experimental-ct-vue";

import { checkNoskeCredential } from "../../../server/utils/noske-credential-check";

test.describe("credential checks against NoSketch", () => {
	const originalFetch = Reflect.get(globalThis, "$fetch");

	test.afterEach(() => {
		Reflect.set(globalThis, "$fetch", originalFetch);
	});

	for (const { version, path } of [
		{ version: "openapi", path: "/ca/api/corpora" },
		{ version: "bonito", path: "/corpora" },
	] as const) {
		test(`checks the ${version} corpus list with the submitted credentials`, async () => {
			const raw = testRawFetch({ ok: true, status: 200, _data: { data: [] } });
			await expect(checkNoskeCredential({ base, version }, authorization)).resolves.toBe(
				"accepted",
			);
			expect(raw[0]).toMatchObject([
				path,
				{ baseURL: base, headers: { Authorization: authorization }, retry: 0, redirect: "error" },
			]);
		});
	}

	for (const { status, result } of [
		{ status: 401, result: "rejected" },
		{ status: 403, result: "rejected" },
		{ status: 500, result: "unavailable" },
		{ status: 200, result: "unavailable" },
	]) {
		test(`classifies a response without a corpus list (HTTP ${status})`, async () => {
			testRawFetch({ ok: status === 200, status, _data: "<html>" });
			await expect(checkNoskeCredential({ base, version: "bonito" }, authorization)).resolves.toBe(
				result,
			);
		});
	}
});

const base = "https://example.test";
const authorization = "Basic dXNlcjpwYXNz";

function testRawFetch(response: { ok: boolean; status: number; _data: unknown }) {
	const calls: unknown[][] = [];
	Reflect.set(globalThis, "$fetch", {
		raw: async (...args: unknown[]) => {
			calls.push(args);
			return response;
		},
	});
	return calls;
}
