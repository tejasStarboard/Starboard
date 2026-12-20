const SPECIAL_PARTS: Record<string, string> = {
  crm: "CRM",
  os: "OS",
}

/** Turn a federated package id (`quotes-mfe`) into a label people can read. */
export function remoteDisplayName(name: string): string {
  const stem = name.endsWith("-mfe") ? name.slice(0, -"-mfe".length) : name
  return stem
    .split("-")
    .filter(Boolean)
    .map(
      (part) =>
        SPECIAL_PARTS[part] ?? part.charAt(0).toUpperCase() + part.slice(1)
    )
    .join(" ")
}
