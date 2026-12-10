import { useForm } from "@tanstack/react-form"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import { useAuth } from "@workspace/auth/react"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useEffect } from "react"

import { afterAuthPath } from "@/lib/after-auth-path"
import { signupSchema } from "@/lib/auth-schemas"

export const Route = createFileRoute("/signup")({
  component: SignupPage,
})

function SignupPage() {
  const { signUpEmail, session } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (session) {
      void navigate({ to: afterAuthPath(session) })
    }
  }, [session, navigate])

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
    validators: {
      onSubmit: signupSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        await signUpEmail({
          email: value.email,
          password: value.password,
          name: value.name.trim() || undefined,
        })
        await navigate({ to: "/select-org" })
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Sign up failed")
      }
    },
  })

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-4 p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">Create account</h1>
        <p className="text-sm text-muted-foreground">
          Registers with Better Auth on the platform auth service.
        </p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void form.handleSubmit()
        }}
      >
        <FieldGroup>
          <form.Field name="name">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  type="text"
                  autoComplete="name"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </Field>
            )}
          </form.Field>
          <form.Field name="email">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={isInvalid || undefined}>
                  <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="email"
                    autoComplete="email"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={isInvalid || undefined}
                  />
                  {isInvalid ? (
                    <FieldError errors={field.state.meta.errors} />
                  ) : null}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="password">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={isInvalid || undefined}>
                  <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="password"
                    autoComplete="new-password"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={isInvalid || undefined}
                  />
                  {isInvalid ? (
                    <FieldError errors={field.state.meta.errors} />
                  ) : null}
                </Field>
              )
            }}
          </form.Field>
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting] as const}
          >
            {([canSubmit, isSubmitting]) => (
              <Button type="submit" disabled={!canSubmit || isSubmitting}>
                {isSubmitting ? "Creating…" : "Sign up"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
      </form>
      <p className="text-xs text-muted-foreground">
        Already have an account?{" "}
        <Button
          variant="link"
          size="sm"
          className="h-auto px-0 text-xs"
          render={<Link to="/login" />}
        >
          Sign in
        </Button>
      </p>
    </div>
  )
}
