// One lazy loader per template, so the agreement text is only fetched when the user picks it.
// Bundled at build time from the shared template dataset, so nothing is read from disk at runtime.
const loaders: Record<string, () => Promise<{ default: string }>> = {
  "cloud-service-agreement": () => import("../../../templates/cloud-service-agreement.md?raw"),
  "service-level-agreement": () => import("../../../templates/service-level-agreement.md?raw"),
  "data-processing-agreement": () => import("../../../templates/data-processing-agreement.md?raw"),
  "design-partner-agreement": () => import("../../../templates/design-partner-agreement.md?raw"),
  "professional-services-agreement": () => import("../../../templates/professional-services-agreement.md?raw"),
  "partnership-agreement": () => import("../../../templates/partnership-agreement.md?raw"),
  "business-associate-agreement": () => import("../../../templates/business-associate-agreement.md?raw"),
  "software-license-agreement": () => import("../../../templates/software-license-agreement.md?raw"),
  "pilot-agreement": () => import("../../../templates/pilot-agreement.md?raw"),
  "ai-addendum": () => import("../../../templates/ai-addendum.md?raw"),
};

/** The markdown of a catalog document other than the Mutual NDA. */
export async function loadTemplate(id: string): Promise<string> {
  const load = loaders[id];
  if (!load) throw new Error(`No template for document "${id}"`);
  return (await load()).default;
}
