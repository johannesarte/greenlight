import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { draftPolicyRulesFromText } from "./policy.server";

export const draftPolicyRules = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ text: z.string().trim().min(20).max(20000) }).parse(d))
  .handler(async ({ data }) => draftPolicyRulesFromText(data.text));
