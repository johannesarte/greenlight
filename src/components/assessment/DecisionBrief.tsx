import { ASK_QUESTION, labelFor } from "@/lib/assessment/questions";
import { COUNTRY_NAMES } from "@/lib/assessment/country";
import type { Assessment } from "@/lib/assessment/engine";
import type { Answers } from "@/lib/assessment/schema";

export function DecisionBrief({ answers, result }: { answers: Answers; result: Assessment }) {
  return <section className="decision-brief hidden print:block">
    <header className="flex justify-between border-b pb-2"><strong>Greenlight · Decision brief</strong><span>{new Date().toISOString().slice(0, 10)}</span></header>
    <h1 className="mt-2 text-lg font-semibold">{answers.tool.name || "AI tool"} — {result.light === "red" ? "Stop" : result.light === "amber" ? `Go after ${result.openSteps} steps` : "Go"}</h1>
    <p>{answers.tool.vendor || "Vendor not specified"} · {COUNTRY_NAMES[answers.country]} · {labelFor("org_type", answers.org_type)}</p>
    <p>Purpose: {answers.purposes.map((p) => labelFor("purposes", p)).join(", ") || "Unknown"} · Data: {answers.data_categories.map((d) => labelFor("data_categories", d)).join(", ") || "Unknown"}</p>
    {result.unknownFields.length ? <p className="mt-2"><strong>Questions still open:</strong> {result.unknownFields.map((f) => ASK_QUESTION[f]).join(" ")}</p> : null}
    {(["law", "advice", "policy"] as const).map((layer) => <section key={layer} className="mt-3">
      <h2 className="border-b font-semibold">{layer === "law" ? "Legal requirements" : layer === "advice" ? "Recommendations" : "Internal policy"}</h2>
      {result.fired.filter((r) => r.layer === layer && r.id !== "UNKNOWNS").map((r) => <div key={r.id} className="brief-rule mt-1">
        <p><strong>{r.done ? "Done" : r.then.light === "red" ? "Stop" : r.then.light === "amber" ? "To do" : "Note"}: {r.title}</strong> {r.then.owner ? `· ${r.then.owner}` : ""} — {r.then.obligation}</p>
        <p className="text-muted-foreground">{r.id} · {r.law}, {r.article} · Reviewed: {r.reviewed} {r.source_url ? <a href={r.source_url}>· Official source</a> : r.quote ? `· From your policy: “${r.quote}”` : r.layer === "policy" ? "· Example internal rule" : ""}</p>
      </div>)}
    </section>)}
    <footer className="mt-3 border-t pt-2">Demo decision support, not legal advice. Hand-written rules require legal review before real procurement.</footer>
  </section>;
}