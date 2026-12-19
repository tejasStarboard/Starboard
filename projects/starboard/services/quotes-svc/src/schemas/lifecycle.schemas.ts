import { z } from "zod"

export const restoreHistorySchema = z.object({
  mode: z.enum(["copy", "replace"]).optional(),
})

export type RestoreHistoryBody = z.infer<typeof restoreHistorySchema>
