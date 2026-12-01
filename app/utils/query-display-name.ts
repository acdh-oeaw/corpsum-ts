export function getQueryDisplayName(
	query: Pick<CorpusQuery, "name" | "type" | "userInput">,
	fallback = query.userInput ? `${query.type}: ${query.userInput}` : "",
) {
	return query.name?.trim() || fallback;
}

export function getQuerySeriesName(
	query: Pick<CorpusQuery, "name" | "type" | "userInput" | "corpus" | "subCorpus">,
) {
	const label = getQueryDisplayName(query);
	if (query.name?.trim() || !query.corpus) return label;
	return `${label} (${query.corpus}${query.subCorpus ? ` / ${query.subCorpus}` : ""})`;
}
