// Rules are data, not code: each one names its law, article, official source and the date a
// person last reviewed it. The engine (engine.ts) only matches conditions; it holds no law.

export type Light = "green" | "amber" | "red";
export type Layer = "law" | "advice" | "policy";
export type PackId = "base" | "national_se" | "public_sector" | "hr" | "schools" | "policy";
export type Owner = "Legal" | "IT" | "HR" | "Management";
export type Effort = "Hours" | "Days" | "Weeks";

export type Condition =
  | { always: true }
  | { all: Condition[] }
  | { any: Condition[] }
  | { field: string; equals: string }
  | { field: string; not: string }
  | { field: string; contains_any: string[] }
  | { field: string; gte: number };

export interface Rule {
  id: string;
  pack: PackId;
  layer: Layer;
  law: string;
  article: string;
  /** The official text, linked to the article where the source allows it. */
  source_url?: string;
  /** A readable copy of the same article, shown beside the official text. */
  explainer_url?: string;
  law_version?: string;
  reviewed: string;
  title: string;
  when: Condition;
  then: {
    light: Light;
    obligation: string;
    owner?: Owner;
    effort?: Effort;
    /** For red rules: the change that would turn the light amber. */
    fix?: string;
    /** Ready-to-paste requirement for tender documents, shown to public bodies. */
    tender?: string;
  };
}

const AI_ACT = {
  law: "EU AI Act",
  source_url: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj",
  law_version: "2026-07-27 (as amended by Regulation (EU) 2026/1744)",
  reviewed: "2026-12-12",
};
const GDPR = {
  law: "GDPR",
  source_url: "https://eur-lex.europa.eu/eli/reg/2016/679/oj",
  law_version: "2016-04-27",
  reviewed: "2026-12-12",
};
// Official HTML edition on EUR-Lex, which has an anchor per article.
const AI_ACT_HTML = "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202401689";
/** Links for one AI Act article: the official text and the readable copy in the AI Act Explorer. */
const aiActArticle = (n: number) => ({
  source_url: `${AI_ACT_HTML}#art_${n}`,
  explainer_url: `https://artificialintelligenceact.eu/article/${n}/`,
});
// Voluntary frameworks. They sit in the recommendation layer and never change the light.
const NIST_RMF = {
  law: "NIST AI Risk Management Framework (voluntary)",
  source_url: "https://www.nist.gov/itl/ai-risk-management-framework",
  law_version: "AI RMF 1.0",
  reviewed: "2026-12-12",
};
const ADVICE = { law: "Good practice", reviewed: "2026-12-12" };
const POLICY = { law: "Your policy", reviewed: "2026-12-12" };

const personal: Condition = { field: "personal_data", equals: "yes" };
const highRisk: Condition = { field: "risk_class", equals: "high_risk" };
const sePublic: Condition = { field: "se_public", equals: "yes" };
const sensitive: Condition = {
  field: "data_categories",
  contains_any: ["special_category", "biometric", "criminal"],
};

export const RULES: Rule[] = [
  // ---------- Base pack: AI Act ----------
  {
    id: "AIA-PROHIBITED",
    pack: "base",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(5),
    article: "Art. 5",
    title: "Prohibited AI practice",
    when: { field: "risk_class", equals: "prohibited" },
    then: {
      light: "red",
      obligation:
        "Do not use the tool for this purpose. Social scoring, and emotion recognition at work or in education, are banned in the EU.",
      fix: "Drop the banned purpose. The same tool may be acceptable for a different, permitted use.",
    },
  },
  {
    id: "AIA-PROVIDER",
    pack: "base",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(16),
    article: "Art. 16, 25",
    title: "You may count as a provider",
    when: { field: "role", equals: "provider" },
    then: {
      light: "amber",
      obligation:
        "Building an AI system, or putting your own name on one, can make you a provider with heavier duties than a buyer. Get expert legal help before going further.",
      owner: "Legal",
      effort: "Weeks",
    },
  },
  {
    id: "AIA-HIGHRISK-DEPLOYER",
    pack: "base",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(26),
    article: "Art. 26, Annex III",
    title: "High-risk use: deployer duties",
    when: { all: [highRisk, { field: "role", not: "provider" }] },
    then: {
      light: "amber",
      obligation:
        "This purpose is listed as high-risk. Follow the vendor's instructions for use, appoint a trained person to oversee it, keep the logs for at least 6 months and tell staff and affected people that it is used. These duties apply from 2 December 2027.",
      owner: "Legal",
      effort: "Weeks",
      tender:
        "The vendor provides instructions for use and gives us access to the system's logs for at least six months.",
    },
  },
  {
    id: "AIA-FRIA",
    pack: "base",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(27),
    article: "Art. 27",
    title: "Fundamental rights impact assessment",
    when: {
      all: [
        highRisk,
        {
          any: [
            { field: "is_public", equals: "yes" },
            { field: "purposes", contains_any: ["credit_scoring", "insurance_pricing"] },
          ],
        },
      ],
    },
    then: {
      light: "amber",
      obligation:
        "Carry out a fundamental rights impact assessment before first use and notify the market surveillance authority of the result.",
      owner: "Legal",
      effort: "Weeks",
    },
  },
  {
    id: "AIA-TRANSPARENCY",
    pack: "base",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(50),
    article: "Art. 50",
    title: "Tell people it is AI",
    when: {
      field: "public_interaction",
      contains_any: ["chatbot_public", "publishes_generated_content", "deepfake"],
    },
    then: {
      light: "green",
      obligation:
        "Tell people they are talking to an AI, and label AI-generated or manipulated content you publish. This has applied since 2 August 2026.",
      owner: "IT",
      effort: "Hours",
      tender:
        "The tool clearly tells users that they are interacting with AI and marks AI-generated content as such.",
    },
  },
  {
    id: "AIA-LITERACY",
    pack: "base",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(4),
    article: "Art. 4",
    title: "AI training for staff",
    when: { always: true },
    then: {
      light: "green",
      obligation: "Make sure the people who will use the tool get suitable AI training.",
      owner: "HR",
      effort: "Days",
    },
  },

  // ---------- Base pack: GDPR ----------
  {
    id: "GDPR-DPA",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 28",
    title: "Data processing agreement",
    when: { all: [personal, { field: "dpa_signed", not: "yes" }] },
    then: {
      light: "amber",
      obligation:
        "Sign a data processing agreement with the vendor before any personal data goes in.",
      owner: "Legal",
      effort: "Days",
      tender:
        "The vendor signs a data processing agreement under GDPR Art. 28 before any personal data is processed.",
    },
  },
  {
    id: "GDPR-TRANSFER",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Chapter V (Art. 44–49)",
    title: "Data leaving the EU",
    when: { all: [personal, { field: "data_location", not: "eu" }] },
    then: {
      light: "amber",
      obligation:
        "Check that there is a legal basis for sending personal data outside the EU: the vendor's EU–US Data Privacy Framework certification or standard contractual clauses.",
      owner: "Legal",
      effort: "Days",
      tender:
        "Personal data is stored and processed within the EU/EEA, or the vendor documents a valid transfer mechanism for every transfer outside it.",
    },
  },
  {
    id: "GDPR-SPECIAL",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 9, 10, 35",
    title: "Sensitive personal data",
    when: sensitive,
    then: {
      light: "amber",
      obligation:
        "Sensitive data (health, ethnicity, union membership, biometrics, criminal records) needs a specific legal exception, and a data protection impact assessment is required.",
      owner: "Legal",
      effort: "Weeks",
    },
  },
  {
    id: "GDPR-SPECIAL-NO-DPA",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 9, 28",
    title: "Sensitive data without an agreement",
    when: { all: [sensitive, { field: "dpa_signed", equals: "no" }] },
    then: {
      light: "red",
      obligation:
        "Sensitive personal data must not go into a tool whose vendor has not signed a data processing agreement.",
      fix: "Sign a data processing agreement first, or keep sensitive data out of the tool.",
    },
  },
  {
    id: "GDPR-DPIA",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 35",
    title: "Data protection impact assessment",
    when: { all: [personal, { field: "dpia_criteria", gte: 2 }] },
    then: {
      light: "amber",
      obligation:
        "Do a data protection impact assessment (DPIA) before you start. Two or more of the regulators' risk criteria are met; an AI tool counts as new technology, which is one of them.",
      owner: "Legal",
      effort: "Weeks",
    },
  },
  {
    id: "GDPR-ART22",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 22",
    title: "Fully automated decisions about people",
    when: {
      all: [
        { field: "decision_about_people", equals: "automated" },
        { field: "human_override", not: "always" },
      ],
    },
    then: {
      light: "red",
      obligation:
        "People have the right not to be subject to a decision made only by a machine when it affects them significantly.",
      fix: "Make sure a person can always review and override each decision, or confirm a legal basis for automated decisions.",
    },
  },
  {
    id: "GDPR-ART22-SAFEGUARDS",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 22(3)",
    title: "Safeguards for automated decisions",
    when: {
      all: [
        { field: "decision_about_people", equals: "automated" },
        { field: "human_override", equals: "always" },
      ],
    },
    then: {
      light: "amber",
      obligation:
        "Tell affected people that decisions are automated, and give them a simple way to ask for a human review and to contest the outcome.",
      owner: "Legal",
      effort: "Days",
    },
  },
  {
    id: "GDPR-TRAINING",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 5(1)(b), 28",
    title: "Vendor trains on your data",
    when: { all: [personal, { field: "vendor_trains_on_data", equals: "yes" }] },
    then: {
      light: "amber",
      obligation:
        "The vendor reusing personal data to train its models is a new purpose you would have to justify. Opt out, or choose a plan that does not train on your data.",
      owner: "IT",
      effort: "Hours",
    },
  },
  {
    id: "GDPR-RETENTION",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 5(1)(e)",
    title: "Agree how long data is kept",
    when: { all: [personal, { field: "retention", equals: "longer" }] },
    then: {
      light: "amber",
      obligation:
        "Personal data may not be kept longer than needed. Agree a deletion period with the vendor, or switch on automatic deletion.",
      owner: "Legal",
      effort: "Days",
      tender:
        "The vendor deletes our data within an agreed period, and at the latest when the contract ends.",
    },
  },
  {
    id: "GDPR-SUBPROCESSORS",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Art. 28(2), 28(4)",
    title: "Know the vendor's subcontractors",
    when: { all: [personal, { field: "subprocessors", contains_any: ["eu_only", "outside_eu"] }] },
    then: {
      light: "green",
      obligation:
        "Get the vendor's list of subcontractors that handle your data, and make sure the agreement lets you object to new ones.",
      owner: "Legal",
      effort: "Hours",
      tender:
        "The vendor lists every subcontractor that handles our data and its country, and tells us before adding a new one.",
    },
  },
  {
    id: "GDPR-SUBPROCESSOR-TRANSFER",
    pack: "base",
    layer: "law",
    ...GDPR,
    article: "Chapter V (Art. 44–49), Art. 28(4)",
    title: "Subcontractors outside the EU",
    when: { all: [personal, { field: "subprocessors", equals: "outside_eu" }] },
    then: {
      light: "amber",
      obligation:
        "A subcontractor outside the EU means personal data leaves the EU, even when the vendor itself stores it in the EU. Check that each such transfer has a legal basis.",
      owner: "Legal",
      effort: "Days",
    },
  },
  {
    id: "UNKNOWNS",
    pack: "base",
    layer: "law",
    law: "Missing facts",
    article: "—",
    reviewed: "2026-12-12",
    title: "Things you need to find out",
    when: { field: "unknown_count", gte: 1 },
    then: {
      light: "amber",
      obligation: "The answer cannot be a yes until these facts are known.",
      owner: "Management",
      effort: "Hours",
    },
  },

  // ---------- Public sector pack (Sweden) ----------
  {
    id: "AIA-PUBLIC-REGISTER",
    pack: "public_sector",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(49),
    article: "Art. 49(3)",
    title: "Register the use",
    when: { all: [highRisk, { field: "org_type", equals: "public_authority" }] },
    then: {
      light: "amber",
      obligation: "Register your use of the high-risk system in the EU database before first use.",
      owner: "Legal",
      effort: "Days",
    },
  },
  {
    id: "FRIA-DPIA-MERGE",
    pack: "public_sector",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(27),
    article: "Art. 27(4)",
    title: "One combined assessment is enough",
    when: { all: [highRisk, personal, { field: "dpia_criteria", gte: 2 }] },
    then: {
      light: "green",
      obligation:
        "The fundamental rights impact assessment complements the GDPR DPIA, so you can do both as one combined assessment.",
      owner: "Legal",
      effort: "Hours",
    },
  },
  {
    id: "SE-SECRECY",
    pack: "public_sector",
    layer: "law",
    law: "Swedish Public Access to Information and Secrecy Act (OSL)",
    article: "SFS 2009:400",
    source_url:
      "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/offentlighets--och-sekretesslag-2009400_sfs-2009-400/",
    law_version: "2009:400",
    reviewed: "2026-12-12",
    title: "Secrecy check",
    when: { all: [personal, sePublic] },
    then: {
      light: "amber",
      obligation:
        "Check whether the information is covered by secrecy before sharing it with the vendor. Giving the vendor access may count as disclosure.",
      owner: "Legal",
      effort: "Days",
    },
  },
  {
    id: "SE-CLASSIFIED",
    pack: "public_sector",
    layer: "law",
    law: "Swedish Protective Security Act",
    article: "SFS 2018:585",
    source_url:
      "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/sakerhetsskyddslag-2018585_sfs-2018-585/",
    law_version: "2018:585",
    reviewed: "2026-12-12",
    title: "Classified information",
    when: { all: [{ field: "data_categories", contains_any: ["classified"] }, sePublic] },
    then: {
      light: "red",
      obligation:
        "Classified information is not allowed in a commercial cloud tool without a protective security review.",
      fix: "Keep classified information out of the tool entirely.",
    },
  },
  {
    id: "SE-US-JURISDICTION",
    pack: "public_sector",
    layer: "advice",
    law: "Swedish public-sector guidance on cloud services",
    article: "Foreign jurisdiction",
    reviewed: "2026-12-12",
    title: "Vendor under US law",
    when: { all: [personal, sePublic, { field: "vendor_jurisdiction", equals: "us" }] },
    then: {
      light: "amber",
      obligation:
        "The vendor is under US law, so US authorities may be able to demand the data even when it is stored in the EU. Weigh this in the secrecy check before sharing anything covered by secrecy.",
      owner: "Legal",
      effort: "Days",
    },
  },
  {
    id: "LOU-REQUIREMENTS",
    pack: "public_sector",
    layer: "law",
    law: "Swedish Public Procurement Act (LOU)",
    article: "SFS 2016:1145",
    source_url:
      "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-20161145-om-offentlig-upphandling_sfs-2016-1145/",
    law_version: "2016:1145",
    reviewed: "2026-12-12",
    title: "Put the requirements in the tender",
    when: sePublic,
    then: {
      light: "green",
      obligation:
        "Write the requirements listed under “For the tender documents” into the procurement, so the vendor commits to them in the contract.",
      owner: "Legal",
      effort: "Days",
    },
  },

  // ---------- National pack: Sweden ----------
  {
    id: "SE-SUPERVISION",
    pack: "national_se",
    layer: "law",
    law: "Swedish supervision",
    article: "IMY; SOU 2025:101",
    source_url: "https://www.imy.se/",
    reviewed: "2026-12-12",
    title: "Who supervises in Sweden",
    when: { always: true },
    then: {
      light: "green",
      obligation:
        "IMY supervises data protection in Sweden; report personal data breaches there. Post- och telestyrelsen is proposed as the main AI Act supervisor, but is not yet designated.",
    },
  },
  {
    id: "SE-CHILD-CONSENT",
    pack: "national_se",
    layer: "law",
    law: "Swedish Data Protection Act",
    article: "SFS 2018:218, ch. 2 § 4 (GDPR Art. 8)",
    source_url:
      "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-2018218-med-kompletterande-bestammelser_sfs-2018-218/",
    law_version: "2018:218",
    reviewed: "2026-12-12",
    title: "Children's consent age is 13",
    when: { all: [personal, { field: "affected_groups", contains_any: ["children"] }] },
    then: {
      light: "green",
      obligation:
        "In Sweden a child can consent to online services from the age of 13. For younger children a guardian must consent.",
      owner: "Legal",
      effort: "Hours",
    },
  },

  // ---------- Country notes (EU base) ----------
  {
    id: "NATIONAL-NOT-COVERED",
    pack: "base",
    layer: "advice",
    law: "Coverage",
    article: "National law",
    reviewed: "2026-12-12",
    title: "National rules not covered yet",
    when: { field: "national", equals: "none" },
    then: {
      light: "green",
      obligation:
        "The EU rules here apply the same in every member state, but your country's own rules are not covered yet. Check national law on supervision, public-sector secrecy and procurement separately.",
      owner: "Legal",
      effort: "Days",
    },
  },
  {
    id: "NON-EU-SCOPE",
    pack: "base",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(2),
    article: "Art. 2(1)",
    title: "Outside the EU",
    when: { field: "national", equals: "non_eu" },
    then: {
      light: "green",
      obligation:
        "The AI Act still applies when the tool is offered in the EU or its output is used in the EU. Your own country's rules are outside what this assessment covers.",
    },
  },

  // ---------- HR pack ----------
  {
    id: "HR-WORKER-REPS",
    pack: "hr",
    layer: "law",
    ...AI_ACT,
    ...aiActArticle(26),
    article: "Art. 26(7)",
    title: "Inform staff and their representatives",
    when: { field: "purposes", contains_any: ["recruitment", "worker_management"] },
    then: {
      light: "amber",
      obligation:
        "Before using a high-risk AI system at work, inform the affected workers and their representatives. Tell job applicants that AI is used.",
      owner: "HR",
      effort: "Days",
    },
  },

  // ---------- Schools pack ----------
  {
    id: "SCHOOL-CHILDREN",
    pack: "schools",
    layer: "law",
    ...GDPR,
    article: "Art. 8, Recital 38",
    title: "Children's data",
    when: { all: [personal, { field: "affected_groups", contains_any: ["children"] }] },
    then: {
      light: "amber",
      obligation:
        "Children's personal data needs extra protection: use as little as possible, explain the use in words a child understands and check whether guardians must consent.",
      owner: "Legal",
      effort: "Days",
    },
  },

  // ---------- Recommendations (not legally required) ----------
  {
    id: "REC-CONFIDENTIAL",
    pack: "base",
    layer: "advice",
    ...ADVICE,
    article: "Confidentiality",
    title: "Secret or classified information",
    when: {
      all: [
        { field: "data_categories", contains_any: ["classified"] },
        { field: "se_public", not: "yes" },
      ],
    },
    then: {
      light: "amber",
      obligation:
        "Before trade secrets or other confidential material goes in, confirm in the contract that the vendor keeps it confidential and does not reuse it.",
      owner: "Legal",
      effort: "Days",
    },
  },
  {
    id: "REC-PILOT",
    pack: "base",
    layer: "advice",
    ...NIST_RMF,
    article: "Measure",
    title: "Start with a pilot",
    when: { any: [highRisk, { field: "scale", contains_any: ["medium", "large"] }] },
    then: {
      light: "green",
      obligation:
        "Pilot with a small group first, on anonymised or test data where possible, before rolling out widely.",
      owner: "Management",
      effort: "Weeks",
    },
  },
  {
    id: "REC-EU-LOCATION",
    pack: "base",
    layer: "advice",
    ...ADVICE,
    article: "Data location",
    title: "Prefer EU data storage",
    when: { all: [personal, { field: "data_location", not: "eu" }] },
    then: {
      light: "green",
      obligation: "Ask the vendor for a plan that stores and processes data in the EU.",
      owner: "IT",
      effort: "Hours",
    },
  },
  {
    id: "REC-HUMAN-DECIDES",
    pack: "base",
    layer: "advice",
    ...ADVICE,
    article: "Human oversight",
    title: "Keep a person deciding",
    when: { field: "decision_about_people", equals: "supports_human" },
    then: {
      light: "green",
      obligation:
        "Have a person make every decision that goes against someone, such as a rejection, rather than accepting the tool's suggestion.",
      owner: "Management",
      effort: "Hours",
    },
  },
  {
    id: "REC-OPT-OUT",
    pack: "base",
    layer: "advice",
    ...ADVICE,
    article: "Training on your data",
    title: "Switch on the opt-out",
    when: { field: "vendor_trains_on_data", equals: "opt_out" },
    then: {
      light: "green",
      obligation:
        "Turn on the vendor's opt-out from model training before anyone starts using the tool.",
      owner: "IT",
      effort: "Hours",
    },
  },
  {
    id: "REC-STAFF-ACCESS",
    pack: "base",
    layer: "advice",
    ...ADVICE,
    article: "Vendor staff access",
    title: "Limit who at the vendor can read it",
    when: { all: [personal, { field: "vendor_staff_access", equals: "yes" }] },
    then: {
      light: "green",
      obligation:
        "Ask the vendor to switch off staff review of what you put in, or to limit it to cases you approve.",
      owner: "IT",
      effort: "Hours",
      tender: "The vendor's staff do not read our content without our approval.",
    },
  },
  {
    id: "REC-NO-TRAINING-CLAUSE",
    pack: "base",
    layer: "advice",
    ...ADVICE,
    article: "Training on your data",
    title: "Rule out training in the contract",
    when: { all: [personal, { field: "vendor_trains_on_data", not: "no" }] },
    then: {
      light: "green",
      obligation: "Write into the contract that the vendor may not train its models on your data.",
      owner: "Legal",
      effort: "Hours",
      tender: "The vendor does not use our data to train or improve its models.",
    },
  },
  {
    id: "REC-MONITORING",
    pack: "base",
    layer: "advice",
    ...NIST_RMF,
    article: "Manage",
    title: "Keep checking after launch",
    when: { any: [highRisk, { field: "scale", contains_any: ["medium", "large"] }] },
    then: {
      light: "green",
      obligation:
        "Check a sample of the tool's answers regularly after launch, for example every month, and write down what you find.",
      owner: "IT",
      effort: "Hours",
    },
  },
  {
    id: "REC-INCIDENT-PLAN",
    pack: "base",
    layer: "advice",
    ...NIST_RMF,
    article: "Manage",
    title: "Agree what happens when it goes wrong",
    when: { any: [highRisk, personal] },
    then: {
      light: "green",
      obligation:
        "Decide who staff report a wrong or harmful answer to, and who can switch the tool off.",
      owner: "Management",
      effort: "Hours",
    },
  },
  {
    id: "REC-LIABILITY",
    pack: "base",
    layer: "advice",
    law: "Product Liability Directive (EU) 2024/2853",
    article: "Contract tip",
    source_url: "https://eur-lex.europa.eu/eli/dir/2024/2853/oj",
    law_version: "2024-10-23",
    reviewed: "2026-12-12",
    title: "Check the vendor's liability terms",
    when: { field: "involvement", contains_any: ["use_as_is", "customise"] },
    then: {
      light: "green",
      obligation:
        "Read what the contract says about who pays if the tool causes damage. The EU's product liability rules cover software and AI, but they bind the maker, so your own protection comes from the contract.",
      owner: "Legal",
      effort: "Hours",
    },
  },
  {
    id: "REC-GPAI-CODE",
    pack: "base",
    layer: "advice",
    law: "EU General-Purpose AI Code of Practice (voluntary)",
    article: "Signatories",
    source_url: "https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai",
    reviewed: "2026-12-12",
    title: "The model's maker has signed the EU code of practice",
    when: { field: "gpai_code_signed", equals: "yes" },
    then: {
      light: "green",
      obligation:
        "A good sign about the maker of the AI model. It is voluntary and places no duty on you, so it does not replace any step above.",
    },
  },
  {
    id: "REC-REVIEW-DATE",
    pack: "base",
    layer: "advice",
    ...ADVICE,
    article: "Follow-up",
    title: "Set a review date",
    when: { always: true },
    then: {
      light: "green",
      obligation: "Decide now when you will review this decision again, for example in 12 months.",
      owner: "Management",
      effort: "Hours",
    },
  },

  // ---------- Internal policy (switchable, can only make the result stricter) ----------
  {
    id: "POL-NO-TRAINING",
    pack: "policy",
    layer: "policy",
    ...POLICY,
    article: "Internal rule",
    title: "No personal data to vendors that train on it",
    when: { all: [personal, { field: "vendor_trains_on_data", equals: "yes" }] },
    then: {
      light: "red",
      obligation:
        "Your policy forbids sending personal data to a vendor that trains its models on it.",
      fix: "Require an opt-out from training in the contract.",
    },
  },
  {
    id: "POL-EU-ONLY",
    pack: "policy",
    layer: "policy",
    ...POLICY,
    article: "Internal rule",
    title: "Personal data must stay in the EU",
    when: { all: [personal, { field: "data_location", equals: "non_eu" }] },
    then: {
      light: "red",
      obligation: "Your policy requires personal data to be stored and processed in the EU.",
      fix: "Choose a plan with EU data storage, or another vendor.",
    },
  },
  {
    id: "POL-NO-SENSITIVE",
    pack: "policy",
    layer: "policy",
    ...POLICY,
    article: "Internal rule",
    title: "No sensitive data in any AI tool",
    when: sensitive,
    then: {
      light: "red",
      obligation: "Your policy forbids putting sensitive personal data into AI tools.",
      fix: "Keep sensitive data out of the tool.",
    },
  },
  {
    id: "POL-IT-APPROVAL",
    pack: "policy",
    layer: "policy",
    ...POLICY,
    article: "Internal rule",
    title: "New AI tools need IT approval",
    when: { always: true },
    then: {
      light: "amber",
      obligation: "Get IT approval before the tool is used.",
      owner: "IT",
      effort: "Days",
    },
  },
];

export const POLICY_RULES = RULES.filter((r) => r.pack === "policy");

// ---------- Data guide: which kinds of data may go into this tool ----------
// Same five rows for every tool. The first level whose condition matches gives the answer,
// so the last level of each row always matches.
export interface DataGuideRow {
  id: string;
  label: string;
  examples: string;
  reviewed: string;
  levels: { when: Condition; light: Light; text: string }[];
}

export const DATA_GUIDE: DataGuideRow[] = [
  {
    id: "public",
    label: "Public information",
    examples: "Press releases, published decisions",
    reviewed: "2026-12-12",
    levels: [{ when: { always: true }, light: "green", text: "Fine to put in." }],
  },
  {
    id: "internal",
    label: "Internal, not personal",
    examples: "Draft texts, internal plans",
    reviewed: "2026-12-12",
    levels: [
      {
        when: { field: "vendor_trains_on_data", equals: "no" },
        light: "green",
        text: "Fine to put in: the vendor does not train on your data.",
      },
      {
        when: { field: "vendor_trains_on_data", equals: "opt_out" },
        light: "amber",
        text: "Fine once the opt-out from training is switched on.",
      },
      {
        when: { field: "vendor_trains_on_data", equals: "yes" },
        light: "red",
        text: "Keep it out: the vendor trains on what you put in.",
      },
      {
        when: { always: true },
        light: "amber",
        text: "Wait until you know whether the vendor trains on your data.",
      },
    ],
  },
  {
    id: "personal",
    label: "Personal data",
    examples: "Names, emails, case details about a person",
    reviewed: "2026-12-12",
    levels: [
      {
        when: {
          all: [
            { field: "dpa_signed", equals: "yes" },
            { field: "data_location", equals: "eu" },
          ],
        },
        light: "green",
        text: "Allowed: the agreement with the vendor is signed and the data stays in the EU.",
      },
      {
        when: { field: "dpa_signed", equals: "no" },
        light: "red",
        text: "Keep it out until the agreement with the vendor is signed.",
      },
      {
        when: { always: true },
        light: "amber",
        text: "Only with a signed agreement with the vendor and an approved storage location.",
      },
    ],
  },
  {
    id: "sensitive",
    label: "Sensitive personal data",
    examples: "Health, ethnicity, union membership, personal identity numbers",
    reviewed: "2026-12-12",
    levels: [
      {
        when: { always: true },
        light: "red",
        text: "Usually no. Only after an impact assessment (DPIA) and with a specific legal basis.",
      },
    ],
  },
  {
    id: "secret",
    label: "Secret or classified",
    examples: "Information covered by secrecy, security-protected information",
    reviewed: "2026-12-12",
    levels: [
      {
        when: { always: true },
        light: "red",
        text: "Keep it out, unless it is approved for this specific tool.",
      },
    ],
  },
];
