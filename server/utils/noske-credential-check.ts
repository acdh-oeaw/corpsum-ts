import { resolveNoskeTargetPath, type NoskeApiVersion } from "./noske-path";

export type NoskeCredentialCheck = "accepted" | "rejected" | "unavailable";

function classifyCorpusListResponse(response: {
	ok: boolean;
	status: number;
	_data?: { data?: unknown };
}): NoskeCredentialCheck {
	if (response.status === 401 || response.status === 403) return "rejected";
	if (response.ok && Array.isArray(response._data?.data)) return "accepted";
	return "unavailable";
}

export async function checkNoskeCredential(
	noske: { base: string; version: NoskeApiVersion },
	authorization: string,
): Promise<NoskeCredentialCheck> {
	try {
		const response = await $fetch.raw<{ data?: unknown }>(
			resolveNoskeTargetPath(noske.version, "/ca/api/corpora"),
			{
				baseURL: noske.base,
				headers: { Authorization: authorization, Accept: "application/json" },
				timeout: 5000,
				retry: 0,
				redirect: "error",
				ignoreResponseError: true,
			},
		);
		return classifyCorpusListResponse(response);
	} catch {
		return "unavailable";
	}
}
