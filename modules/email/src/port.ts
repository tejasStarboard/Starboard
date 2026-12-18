import { InjectionToken } from "@workspace/module-kit"

export type EmailAddress = string

export type SendEmailInput = {
  to: EmailAddress | EmailAddress[]
  subject: string
  text?: string
  html?: string
  from?: EmailAddress
}

export type SendEmailResult = {
  id: string
}

export interface EmailPort {
  send(input: SendEmailInput): Promise<SendEmailResult>
}

export const EmailToken = new InjectionToken<EmailPort>("EmailPort")
