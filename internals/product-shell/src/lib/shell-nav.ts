/** Host chrome paths come from product remotes, not the static route table. */
export function shellHref(path: string): "/" {
  return path as "/"
}
