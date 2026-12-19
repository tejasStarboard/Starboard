import { CaretDownIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { ButtonGroup } from "@workspace/ui/components/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";

import type { RateOption } from "@/components/rates/rate-option-model";

export function RateOptionTabs({
  options,
  activeId,
  disabled,
  onSelect,
  onRemove,
  onAddAlternative,
  onAddManual,
}: {
  options: RateOption[];
  activeId: string;
  disabled: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onAddAlternative: () => void;
  onAddManual: () => void;
}) {
  return (
    <Tabs
      value={activeId}
      onValueChange={(value) => {
        if (value) onSelect(value);
      }}
      className="gap-3"
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 overflow-x-auto py-px">
          <TabsList className="!h-auto w-max flex-nowrap justify-start gap-1 bg-transparent p-0">
            {options.map((option) => (
              <TabsTrigger
                key={option.id}
                value={option.id}
                className="!h-8 flex-none shrink-0 gap-1.5 border border-border bg-background px-2.5 text-muted-foreground shadow-none after:hidden data-active:border-foreground/40 data-active:bg-muted data-active:text-foreground data-active:shadow-none"
              >
                <span className="truncate">{option.label}</span>
                <Badge
                  variant="secondary"
                  className="text-xs font-normal uppercase"
                >
                  {option.kind}
                </Badge>
                {options.length > 1 ? (
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Remove ${option.label}`}
                    className="rounded-none p-0.5 text-muted-foreground hover:text-foreground"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (disabled) return;
                      onRemove(option.id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      event.stopPropagation();
                      if (disabled) return;
                      onRemove(option.id);
                    }}
                  >
                    <XIcon className="size-3" />
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <ButtonGroup aria-label="Alternative" className="shrink-0">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            className="h-8 gap-1.5 text-muted-foreground"
            onClick={onAddAlternative}
          >
            <PlusIcon className="size-3.5" />
            Add Alternative
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={disabled}
                  className="h-8 px-2 text-muted-foreground"
                  aria-label="More alternative options"
                />
              }
            >
              <CaretDownIcon className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem disabled={disabled} onClick={onAddManual}>
                Add manual rate
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </ButtonGroup>
      </div>
    </Tabs>
  );
}
