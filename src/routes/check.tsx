import { createFileRoute, redirect } from "@tanstack/react-router";

// The check used to live here; it now starts on the home page.
export const Route = createFileRoute("/check")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
