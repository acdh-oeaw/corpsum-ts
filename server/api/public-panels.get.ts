import { isVisualizationType } from "@/lib/visualization-types";
import { PublishedVisualizationModel } from "~/server/models/publishedvisualizations.schema";

export default defineEventHandler(async () => {
	const panels = await PublishedVisualizationModel.find(
		{ isPublic: true },
		{
			_id: 0,
			uid: 1,
			title: 1,
			description: 1,
			publisherUsername: 1,
			publishedAt: 1,
			visualizations: 1,
		},
	)
		.sort({ publishedAt: -1, uid: 1 })
		.lean();

	return panels.map((panel) => ({
		uid: panel.uid,
		title: panel.title,
		description: panel.description,
		publisherUsername: panel.publisherUsername,
		publishedAt: panel.publishedAt.toISOString(),
		visualizations: [...new Set(panel.visualizations.filter(isVisualizationType))],
	}));
});
