import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { rewriteGuidelineLines } from "./guideline.server";

export const rewriteGuideline = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    lines: z.array(z.object({ id: z.string().max(80), text: z.string().trim().min(1).max(400) })).min(1).max(40),
  }).parse(d))
  .handler(async ({ data }) => rewriteGuidelineLines(data.lines));
