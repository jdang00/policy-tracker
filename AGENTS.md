<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read `convex/_generated/ai/guidelines.md` first** for important guidelines on how to correctly use Convex APIs and patterns. The file contains rules that override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running `npx convex ai-files install`.

<!-- convex-ai-end -->

# Policy Tracker Project Notes

## Product Brief

Policy Tracker is a living, interactive resource for the AOSA National Advocacy Committee 2026-2027. It helps optometry students and advocates understand the current state of optometric scope of practice across all 50 states.

The core problem is that scope of practice varies dramatically by state, changes frequently, and is scattered across sources that students and advocates rarely have time to synthesize. The product should provide a single place to see where the profession stands and where it is moving.

The core experience is an interactive 50-state map displaying current scope of practice status by category, paired with a live feed aggregating legislative updates, state OD association news, and advocacy developments across the country. States should be color-coded by status, filterable by scope category, and updated continuously from tracked sources.

The goal is to turn scattered information into a strategic advocacy tool. It should equip every AOSA Trustee, Trustee Elect, and student advocate with a clear picture of the landscape so advocacy energy goes where it matters most.

The audience includes students entering advocacy for the first time, experienced advocates who need current intelligence, and anyone who wants to know where optometry stands and where it is going.

## Engineering Ground Rules

- Use Bun for package management, scripts, and local development commands.
- Use Convex as the backend and take advantage of Convex features for live data, subscriptions, mutations, scheduled work, and server-side organization.
- Before editing Convex code, read `convex/_generated/ai/guidelines.md` and follow its rules.
- Keep the implementation simple and conventional. Prefer standard framework patterns over clever abstractions.
- Do not start coding from this brief alone unless explicitly asked.

## Frontend Ground Rules

- Use `shadcn-svelte` for UI components.
- Keep the design simple, clear, and utilitarian.
- Use standard components and familiar interaction patterns.
- Do not be overly creative with the interface. Prioritize clarity, scanability, and maintainability.
- Build the actual product experience first: the map, filters, state status details, and update feed. Avoid marketing-page treatment unless explicitly requested.
