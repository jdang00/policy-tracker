import us from 'us-atlas/states-albers-10m.json';
import { geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, GeometryObject } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';

type StateProperties = {
	name: string;
};

type AtlasTopology = Topology<{
	states: GeometryCollection<StateProperties>;
}>;

const topology = us as unknown as AtlasTopology;
const path = geoPath();

export const stateFeatures = feature(topology, topology.objects.states) as FeatureCollection<
	GeometryObject,
	StateProperties
>;

export const getStateFeature = (fips: string) =>
	stateFeatures.features.find((stateFeature) => String(stateFeature.id) === fips) ?? null;

export const getStatePath = (stateFeature: Feature<GeometryObject, StateProperties>) =>
	path(stateFeature);

export const getStateCentroid = (stateFeature: Feature<GeometryObject, StateProperties>) =>
	path.centroid(stateFeature);

export const getStateViewBox = (stateFeature: Feature<GeometryObject, StateProperties>) => {
	const [[x0, y0], [x1, y1]] = path.bounds(stateFeature);
	const padding = 18;
	const width = Math.max(x1 - x0 + padding * 2, 80);
	const height = Math.max(y1 - y0 + padding * 2, 80);

	return `${x0 - padding} ${y0 - padding} ${width} ${height}`;
};
