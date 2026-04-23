import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const scopeStatus = v.union(
	v.literal('unknown'),
	v.literal('limited'),
	v.literal('moderate'),
	v.literal('broad')
);

export default defineSchema({
	states: defineTable({
		fips: v.string(),
		abbr: v.string(),
		name: v.string(),
		region: v.string(),
		slug: v.string(),
		scopeStatus,
		summary: v.string(),
		lastReviewed: v.union(v.string(), v.null()),
		trackedSources: v.optional(v.number()),
		activeBills: v.optional(v.number()),
		recentUpdates: v.optional(v.number()),
		updatedAt: v.number()
	})
		.index('by_abbr', ['abbr'])
		.index('by_slug', ['slug'])
		.index('by_scopeStatus', ['scopeStatus'])
		.index('by_name', ['name'])
});
