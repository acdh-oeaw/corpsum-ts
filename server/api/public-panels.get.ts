import { isVisualizationType } from "@/lib/visualization-types";
import {
	PublishedVisualizationModel,
	type PublishedVisualizationSchema,
} from "~/server/models/publishedvisualizations.schema";

type PublicPanelFields = Pick<
	PublishedVisualizationSchema,
	| "uid"
	| "title"
	| "description"
	| "publisherUsername"
	| "publishedAt"
	| "visualizations"
	| "queries"
>;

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
			"queries.name": 1,
		},
	)
		.sort({ publishedAt: -1, uid: 1 })
		.lean<Array<PublicPanelFields>>();

	return panels.map((panel) => ({
		uid: panel.uid,
		title: panel.title,
		description: panel.description,
		publisherUsername: panel.publisherUsername,
		publishedAt: panel.publishedAt.toISOString(),
		queryNames: (panel.queries ?? []).flatMap((query) => {
			if (
				!query ||
				typeof query !== "object" ||
				!("name" in query) ||
				typeof query.name !== "string"
			)
				return [];
			return query.name.trim() || [];
		}),
		visualizations: [...new Set(panel.visualizations.filter(isVisualizationType))],
	}));
});
