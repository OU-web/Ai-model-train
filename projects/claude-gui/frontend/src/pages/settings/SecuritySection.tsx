import { Section, helpText } from "./ui";

const ROWS = [
  {
    label: "Command deny-list",
    note: "Blocks some dangerous shell commands. It is a pattern filter, not a sandbox.",
  },
  {
    label: "Checkpoints",
    note: "Snapshots tracked files before a run so changes can be undone.",
  },
  {
    label: "Unrestricted mode",
    note: "Runs commands and edits files without asking. Needs confirmation to enable.",
  },
];

export function SecuritySection() {
  return (
    <Section id="security" title="Security" sub="Read-only. These protections are built in.">
      {ROWS.map((r) => (
        <div key={r.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div>{r.label}</div>
          <div style={helpText}>{r.note}</div>
        </div>
      ))}
    </Section>
  );
}
