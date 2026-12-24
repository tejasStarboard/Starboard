import { defineConfig } from "vite-plus"

export default defineConfig({
  test: {
    include: [
      "tooling/tests/**/*.test.ts",
      "domains/**/src/**/*.test.ts",
      "projects/**/domains/**/src/**/*.test.ts",
      "modules/**/src/**/*.test.ts",
      "projects/**/services/**/src/**/*.test.ts",
    ],
    environment: "node",
  },

  fmt: {
    endOfLine: "lf",
    semi: false,
    singleQuote: false,
    tabWidth: 2,
    trailingComma: "es5",
    printWidth: 80,
    sortPackageJson: false,
    ignorePatterns: [
      "dist/**",
      "coverage/**",
      ".turbo/**",
      "pnpm-lock.yaml",
      ".pnpm-store/**",
      "**/routeTree.gen.ts",
      "modules/db/drizzle/**",
      "remotes/**",
      "shell/**",
      "**/*.hbs",
      "turbo/generators/**",
      "results.sarif",
      "*.sarif",
    ],
    sortTailwindcss: {
      stylesheet: "internals/ui/src/styles/globals.css",
      functions: ["cn", "cva"],
    },
  },

  lint: {
    plugins: ["typescript", "unicorn", "oxc"],
    ignorePatterns: [
      // Vendored agent skills; their scripts are not ours to lint.
      ".agents/skills/**",
      ".cursor/skills/**",
      ".github/skills/**",
      "dist/**",
      "coverage/**",
      ".turbo/**",
      "**/routeTree.gen.ts",
      "modules/db/drizzle/**",
      "remotes/**",
      "shell/**",
      "**/*.hbs",
      "turbo/generators/**",
    ],
    options: {
      typeAware: true,
      // Keep package `typecheck` scripts as the source of truth for now.
      typeCheck: false,
    },
    overrides: [
      {
        files: [
          "projects/**/product/**/*.{ts,tsx}",
          "console/**/*.{ts,tsx}",
          "internals/ui/**/*.{ts,tsx}",
          "internals/shell-kit/**/*.{ts,tsx}",
        ],
        plugins: ["typescript", "react", "unicorn", "oxc"],
        env: {
          browser: true,
        },
        rules: {
          "react/only-export-components": "off",
        },
      },
      {
        files: [
          "platform/**/*.{ts,tsx}",
          "projects/**/services/**/*.{ts,tsx}",
          "projects/**/workers/**/*.{ts,tsx}",
          "projects/**/domains/**/*.{ts,tsx}",
          "domains/**/*.{ts,tsx}",
          "modules/**/*.{ts,tsx}",
          "internals/api-client/**/*.{ts,tsx}",
          "internals/deploy-kit/**/*.{ts,tsx}",
          "internals/mf/**/*.{ts,tsx}",
          "tooling/**/*.{ts,tsx}",
        ],
        env: {
          node: true,
        },
      },
      {
        files: ["**/*.{test,spec}.{ts,tsx}"],
        plugins: ["typescript", "vitest", "unicorn", "oxc"],
      },
    ],
  },
})
