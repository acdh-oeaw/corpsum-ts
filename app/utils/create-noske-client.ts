import createClient from "openapi-fetch";

import { noskeCredentialRejectionHeader } from "~/lib/noske-credential-feedback";
import type { paths } from "~/lib/noske-types";

export const noskeCredentialRejectedEvent = "noske-credential-rejected";

export function notifyNoskeCredentialRejection(url: string, headers: Headers) {
	if (import.meta.server || headers.get(noskeCredentialRejectionHeader) !== "1") return;
	const path = new URL(url, window.location.origin).pathname;
	const instanceId = /^\/api\/noske\/([^/]+)\//u.exec(path)?.[1];
	if (instanceId) {
		window.dispatchEvent(new CustomEvent(noskeCredentialRejectedEvent, { detail: instanceId }));
	}
}

export function createNoskeClient(instanceId: string) {
	const client = createClient<paths>({ baseUrl: `/api/noske/${instanceId}` });
	client.use({
		onResponse({ request, response }) {
			notifyNoskeCredentialRejection(request.url, response.headers);
		},
	});
	return client;
}
