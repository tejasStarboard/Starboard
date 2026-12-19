export type LaneDraftForm = {
  Field: (props: {
    name: string
    children: (field: {
      state: { value: unknown }
      handleChange: (value: never) => void
    }) => React.ReactNode
  }) => React.ReactNode
}
