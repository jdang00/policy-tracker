import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { stateSeeds } from './stateData';

const normalizeAbbr = (abbr: string) => abbr.trim().toUpperCase();

const toSlug = (name: string) => name.toLowerCase().replaceAll(' ', '-');

export const list = query({
	args: {},
	handler: async (ctx) => {
		return await ctx.db.query('states').withIndex('by_name').take(60);
	}
});

export const getByAbbr = query({
	args: { abbr: v.string() },
	handler: async (ctx, args) => {
		return await ctx.db
			.query('states')
			.withIndex('by_abbr', (q) => q.eq('abbr', normalizeAbbr(args.abbr)))
			.unique();
	}
});

export const seedCatalog = mutation({
	args: { confirm: v.literal('seed policy tracker states') },
	handler: async (ctx) => {
		const now = Date.now();
		let inserted = 0;
		let updated = 0;

		for (const state of stateSeeds) {
			const existing = await ctx.db
				.query('states')
				.withIndex('by_abbr', (q) => q.eq('abbr', state.abbr))
				.unique();

			const value = {
				...state,
				slug: toSlug(state.name),
				scopeStatus: 'unknown' as const,
				summary: 'Scope details have not been reviewed yet.',
				lastReviewed: null,
				trackedSources: 0,
				activeBills: 0,
				recentUpdates: 0,
				updatedAt: now
			};

			if (existing === null) {
				await ctx.db.insert('states', value);
				inserted += 1;
			} else {
				await ctx.db.patch(existing._id, {
					fips: value.fips,
					name: value.name,
					region: value.region,
					slug: value.slug,
					trackedSources: value.trackedSources,
					activeBills: value.activeBills,
					recentUpdates: value.recentUpdates
				});
				updated += 1;
			}
		}

		return { inserted, updated, total: stateSeeds.length };
	}
});
