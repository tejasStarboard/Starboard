import type { ComponentType } from "react"

export type ActivityBarItem = {
  id: string
  title: string
  icon: ComponentType<{
    className?: string
    weight?: "duotone" | "regular" | "fill"
  }>
  to: string
  order?: number
  /** Top nav by default; `secondary` pins the item to the activity bar footer. */
  placement?: "primary" | "secondary"
}

export type TopBarItem = {
  id: string
  order?: number
  placement: "start" | "center" | "end"
  render: ComponentType
}

export type StatusBarItem = {
  id: string
  order?: number
  alignment: "left" | "right"
  render: ComponentType
}

export type RemoteContributions = {
  remoteId: string
  activityBar?: ActivityBarItem[]
  topBar?: TopBarItem[]
  statusBar?: StatusBarItem[]
}

export type ContributionSnapshot = {
  activityBar: ActivityBarItem[]
  topBar: TopBarItem[]
  statusBar: StatusBarItem[]
}
