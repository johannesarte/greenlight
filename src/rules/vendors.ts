import { z } from "zod";

import { DATA_LOCATIONS, VENDOR_TRAINING } from "@/lib/assessment/schema";
import stored from "./vendors.json";

const fact = <T extends readonly [string, ...string[]]>(values: T) =>
  z.object({ value: z.enum(values), quote: z.string().min(10), source_url: z.string().url() });

const toolSchema = z.object({
  id: z.string(), name: z.string(), aliases: z.array(z.string()), vendor: z.string(), plan: z.string(),
  /** The day a person last read the vendor's pages behind these facts. */
  verified: z.iso.date(), dpa_url: z.string().url().optional(),
  facts: z.object({
    data_location: fact(DATA_LOCATIONS).optional(),
    vendor_trains_on_data: fact(VENDOR_TRAINING).optional(),
  }),
  /** Pages behind the notes, for a tool whose pages state no fact plainly enough to store. */
  sources: z.array(z.string().url()).optional(),
  notes: z.array(z.string()),
});
export type CatalogTool = z.infer<typeof toolSchema>;

/** Known tools. Like the law, vendor facts are reviewed data with a source, never an AI's memory. */
export const TOOL_CATALOG: CatalogTool[] = z.array(toolSchema).parse(stored);
