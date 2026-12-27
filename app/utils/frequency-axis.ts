/** Translation key for the unit on a frequency axis. Relative values are per million tokens. */
export function getFrequencyAxisKey(mode: "absolute" | "relative", chartMode?: string) {
	if (chartMode === "percent") return "FrequencyAxis.share";
	return mode === "relative" ? "FrequencyAxis.perMillion" : "FrequencyAxis.hits";
}
