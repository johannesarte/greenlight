import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { lookupVendorTerms } from "./vendor.server";

export const lookupVendor = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ tool: z.string().trim().min(2).max(120), vendor: z.string().trim().max(120).default("") }).parse(d))
  .handler(async ({ data }) => lookupVendorTerms(data.tool, data.vendor));
