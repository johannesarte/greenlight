import { z } from "zod";

import type { Condition, Rule } from "@/lib/assessment/rules";
import storedRules from "./rules.json";

const conditionSchema: z.ZodType<Condition> = z.lazy(() => z.union([
  z.object({ always: z.literal(true) }),
  z.object({ all: z.array(conditionSchema) }),
  z.object({ any: z.array(conditionSchema) }),
  z.object({ field: z.string(), equals: z.string() }),
  z.object({ field: z.string(), not: z.string() }),
  z.object({ field: z.string(), contains_any: z.array(z.string()) }),
  z.object({ field: z.string(), gte: z.number() }),
]));

const ruleSchema = z.object({
  id: z.string(), pack: z.enum(["base", "national_se", "public_sector", "hr", "schools", "policy"]),
  layer: z.enum(["law", "recommendation", "policy"]), law: z.string(), article: z.string(),
  reviewed: z.iso.date(), title: z.string(), condition: conditionSchema,
  light: z.enum(["green", "amber", "red"]), obligation: z.string(),
  source_url: z.string().url().optional(), explainer_url: z.string().url().optional(),
  law_version: z.string().optional(), owner: z.enum(["Legal", "IT", "HR", "Management", "Vendor"]).optional(),
  effort: z.enum(["Hours", "Days", "Weeks"]).optional(), fix: z.string().optional(), tender: z.string().optional(),
});

/** Validate the hand-written JSON once; the engine only receives typed, reviewable data. */
export const validatedRules: Rule[] = z.array(ruleSchema).parse(storedRules).map((r) => ({
  id: r.id, pack: r.pack, layer: r.layer === "recommendation" ? "advice" : r.layer,
  law: r.law, article: r.article, reviewed: r.reviewed, title: r.title, when: r.condition,
  ...(r.source_url ? { source_url: r.source_url } : {}),
  ...(r.explainer_url ? { explainer_url: r.explainer_url } : {}),
  ...(r.law_version ? { law_version: r.law_version } : {}),
  then: {
    light: r.light, obligation: r.obligation,
    ...(r.owner ? { owner: r.owner } : {}), ...(r.effort ? { effort: r.effort } : {}),
    ...(r.fix ? { fix: r.fix } : {}), ...(r.tender ? { tender: r.tender } : {}),
  },
}));