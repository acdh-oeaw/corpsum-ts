// oxlint-disable playwright/no-raw-locators
import { expect, test } from "@playwright/experimental-ct-vue";
import {
	VisAxisSelectors,
	VisGroupedBarSelectors,
	VisLineSelectors,
	VisStackedBarSelectors,
} from "@unovis/vue";

import Chart from "@/components/chart.vue";

const series = [
	{
		label: "Articles",
		color: "#ef4444",
		data: [
			[2020, 12],
			[2021, 18],
			[2022, 24],
		] satisfies Array<[number, number]>,
	},
	{
		label: "Books",
		color: "#3b82f6",
		data: [
			[2020, 7],
			[2021, 11],
			[2022, 17],
		] satisfies Array<[number, number]>,
	},
];

test.describe("chart", () => {
	test("keeps horizontal bars proportional when ascending sort reveals a long category label", async ({
		mount,
		page,
	}) => {
		await page.setViewportSize({ width: 480, height: 600 });
		const component = await mount(Chart, {
			props: {
				series: [
					{
						label: "Word forms",
						data: [
							["common", 30],
							["other", 10],
							["longword".repeat(20), 5],
						],
					},
				],
				orientation: "horizontal",
				rowLimit: 2,
				height: 320,
			},
		});
		const bars = component.locator(`.${VisGroupedBarSelectors.bar}`);
		await expect(bars).toHaveCount(2);
		await component.update({ props: { sortOrder: "ascending" } });
		await expect
			.poll(async () => {
				const [larger, smaller] = await bars.evaluateAll((elements) =>
					elements.map((element) => element.getBoundingClientRect().width),
				);
				return larger > 100 && Math.abs(larger - smaller * 2) < 1;
			})
			.toBe(true);
	});

	for (const chartType of ["bar", "stack", "percent"] as const) {
		for (const orientation of ["vertical", "horizontal"] as const) {
			test(`sorts ${orientation} ${chartType} categories and restores their input order`, async ({
				mount,
			}) => {
				const component = await mount(Chart, {
					props: { series, chartType, orientation, height: 320 },
				});
				const labels = component
					.locator(`.${VisAxisSelectors.tickLabel}`)
					.filter({ hasText: /^202[0-2]$/ });
				const descendingDataOrder =
					orientation === "horizontal" ? ["2020", "2021", "2022"] : ["2022", "2021", "2020"];
				const ascendingDataOrder = [...descendingDataOrder].reverse();
				await expect(labels).toHaveText(descendingDataOrder);
				await component.update({ props: { sortOrder: "ascending" } });
				await expect(labels).toHaveText(ascendingDataOrder);
				await component.update({ props: { sortOrder: "descending" } });
				await expect(labels).toHaveText(descendingDataOrder);
			});
		}
	}

	[
		{
			chartType: "line" as const,
			selector: VisLineSelectors.line,
			count: 2,
		},
		{
			chartType: "bar" as const,
			selector: VisGroupedBarSelectors.bar,
			count: 6,
		},
		{
			chartType: "stack" as const,
			selector: VisStackedBarSelectors.bar,
			count: 6,
		},
	].forEach((t) => {
		test(`renders a ${t.chartType} chart with legend and axis labels`, async ({ mount }) => {
			const component = await mount(Chart, {
				props: {
					series: [...series],
					chartType: t.chartType,
					title: "Publications over time",
					xAxis: "Year",
					yAxis: "Mentions",
					height: 320,
				},
			});

			await expect(component).toContainText("Publications over time");
			await expect(component).toContainText("Articles");
			await expect(component).toContainText("Books");
			await expect(component).toContainText("Year");
			await expect(component).toContainText("Mentions");
			await expect(component.locator("svg:not(.lucide)")).toBeVisible();
			await expect(component.locator(`.${t.selector}`)).toHaveCount(t.count);
		});
	});

	test("dims non-hovered series when a legend item is focused", async ({ mount }) => {
		const component = await mount(Chart, {
			props: {
				series: [...series],
				chartType: "line",
				height: 320,
			},
		});

		const lines = component.locator(`.${VisLineSelectors.line}`);

		await component.getByRole("button", { name: "Articles" }).focus();
		await expect
			.poll(async () => {
				return lines.evaluateAll((elements) =>
					elements.map((element) => getComputedStyle(element).opacity),
				);
			})
			.toStrictEqual(["1", "0.3"]);

		await component.getByRole("button", { name: "Articles" }).blur();
		await expect
			.poll(async () => {
				return lines.evaluateAll((elements) =>
					elements.map((element) => getComputedStyle(element).opacity),
				);
			})
			.toStrictEqual(["1", "1"]);
	});

	test("keeps a legend item for each series with the same query name", async ({ mount }) => {
		const component = await mount(Chart, {
			props: { series: series.map((entry) => ({ ...entry, label: "Shared query name" })) },
		});
		await expect(component.getByRole("button", { name: "Shared query name" })).toHaveCount(2);
	});

	test("does not render chart controls when no series are provided", async ({ mount }) => {
		const component = await mount(Chart, {
			props: {
				series: [],
				chartType: "line",
			},
		});

		await expect(component.locator("svg")).toHaveCount(0);
		await expect(component.getByRole("button")).toHaveCount(0);
	});
});
