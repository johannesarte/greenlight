import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { translateDescriptionText } from "./translate.server";

export const translateDescription = createServerFn({ method: "POST" })
  .inputValidator((d) => z
      .object({ text: z.string().trim().min(10).max(4000), vendorText: z.string().trim().max(20000).default("") })
      .parse(d),
  )
  .handler(async ({ data }) => translateDescriptionText(data.text, data.vendorText));
