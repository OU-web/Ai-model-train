import { Section, Toggle } from "./ui";

const ROWS = [
  { label: "Vault", note: "Notes and files Jarvis can read. Arrives in M9." },
  { label: "Voice", note: "Speech in and out for Jarvis. Arrives in M11." },
  { label: "Phone", note: "Reach Jarvis from your phone. Arrives in M17." },
];

export function IntegrationsSection() {
  return (
    <Section id="integrations" title="Integrations" sub="Coming in later milestones. These switches are off until then.">
      {ROWS.map((r) => (
        <Toggle key={r.label} label={r.label} note={r.note} checked={false} disabled />
      ))}
    </Section>
  );
}
