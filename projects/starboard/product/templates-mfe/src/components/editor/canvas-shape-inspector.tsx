import {
  BLEND_MODES,
  resolvedNodeStyle,
  STROKE_ALIGNS,
  STROKE_CAPS,
  STROKE_STYLES,
  type BlendMode,
  type CanvasNode,
  type NodeStyle,
} from "@workspace/documents"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

function colorValue(value: string, fallback: string) {
  return value === "transparent" ? fallback : value
}

export function CanvasShapeInspector({
  node,
  onChange,
}: {
  node: CanvasNode
  onChange: (patch: Partial<CanvasNode>) => void
}) {
  const style = resolvedNodeStyle(node.style)
  const isLine = node.shape === "line"
  const isRect = node.shape !== "ellipse" && !isLine

  function patchStyle(patch: Partial<NodeStyle>) {
    onChange({ style: { ...style, ...patch } })
  }

  function patchRadius(next: number) {
    patchStyle({
      radius: next,
      radiusTopLeft: next,
      radiusTopRight: next,
      radiusBottomRight: next,
      radiusBottomLeft: next,
    })
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <NumberField
          id="node-x"
          label="X"
          value={node.x}
          onChange={(x) => onChange({ x })}
        />
        <NumberField
          id="node-y"
          label="Y"
          value={node.y}
          onChange={(y) => onChange({ y })}
        />
        <NumberField
          id="node-w"
          label="W"
          value={node.w}
          onChange={(w) => onChange({ w: Math.max(w, 1) })}
        />
        <NumberField
          id="node-h"
          label="H"
          value={node.h}
          onChange={(h) => onChange({ h: Math.max(h, isLine ? 0.4 : 1) })}
        />
      </div>
      <NumberField
        id="node-rotation"
        label="Rotation"
        value={node.rotation ?? 0}
        onChange={(rotation) => onChange({ rotation })}
      />
      <div className="grid grid-cols-2 gap-2">
        <Field orientation="horizontal">
          <Checkbox
            checked={Boolean(node.flipX)}
            onCheckedChange={(next) => onChange({ flipX: next === true })}
          />
          <FieldLabel>Flip H</FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <Checkbox
            checked={Boolean(node.flipY)}
            onCheckedChange={(next) => onChange({ flipY: next === true })}
          />
          <FieldLabel>Flip V</FieldLabel>
        </Field>
      </div>
      <NumberField
        id="node-opacity"
        label="Opacity"
        value={style.opacity}
        onChange={(opacity) =>
          patchStyle({ opacity: Math.min(Math.max(opacity, 0), 100) })
        }
      />
      <Field>
        <FieldLabel>Blend</FieldLabel>
        <Select
          value={style.blendMode}
          onValueChange={(value) =>
            patchStyle({
              blendMode: BLEND_MODES.includes(value as BlendMode)
                ? (value as BlendMode)
                : "normal",
            })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BLEND_MODES.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {isLine ? null : (
        <>
          <Field orientation="horizontal">
            <Checkbox
              checked={style.fill !== "transparent"}
              onCheckedChange={(next) =>
                patchStyle({
                  fill:
                    next === true
                      ? colorValue(style.fill, "#f4f4f5")
                      : "transparent",
                })
              }
            />
            <FieldLabel>Fill</FieldLabel>
          </Field>
          {style.fill !== "transparent" ? (
            <Field>
              <FieldLabel htmlFor="node-fill">Fill color</FieldLabel>
              <Input
                id="node-fill"
                type="color"
                value={colorValue(style.fill, "#f4f4f5")}
                onChange={(event) => patchStyle({ fill: event.target.value })}
              />
            </Field>
          ) : null}
        </>
      )}
      <Field orientation="horizontal">
        <Checkbox
          checked={style.strokeWidth > 0 && style.stroke !== "transparent"}
          onCheckedChange={(next) =>
            patchStyle({
              stroke:
                next === true
                  ? colorValue(style.stroke, "#111111")
                  : "transparent",
              strokeWidth: next === true ? Math.max(style.strokeWidth, 1) : 0,
            })
          }
        />
        <FieldLabel>Border</FieldLabel>
      </Field>
      {style.strokeWidth > 0 && style.stroke !== "transparent" ? (
        <>
          <Field>
            <FieldLabel htmlFor="node-stroke">Border color</FieldLabel>
            <Input
              id="node-stroke"
              type="color"
              value={colorValue(style.stroke, "#111111")}
              onChange={(event) => patchStyle({ stroke: event.target.value })}
            />
          </Field>
          <NumberField
            id="node-stroke-width"
            label="Border width"
            value={style.strokeWidth}
            onChange={(strokeWidth) =>
              patchStyle({ strokeWidth: Math.max(strokeWidth, 0) })
            }
          />
          <Field>
            <FieldLabel>Border style</FieldLabel>
            <Select
              value={style.strokeStyle}
              onValueChange={(value) =>
                patchStyle({
                  strokeStyle:
                    value === "dashed" || value === "dotted" ? value : "solid",
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STROKE_STYLES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {isLine ? (
            <Field>
              <FieldLabel>Cap</FieldLabel>
              <Select
                value={style.strokeCap}
                onValueChange={(value) =>
                  patchStyle({
                    strokeCap:
                      value === "round" || value === "square" ? value : "butt",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STROKE_CAPS.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : (
            <Field>
              <FieldLabel>Border position</FieldLabel>
              <Select
                value={style.strokeAlign}
                onValueChange={(value) =>
                  patchStyle({
                    strokeAlign:
                      value === "inside" || value === "outside"
                        ? value
                        : "center",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STROKE_ALIGNS.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        </>
      ) : null}
      {isRect ? (
        <>
          <Field orientation="horizontal">
            <Checkbox
              checked={style.radiusLinked}
              onCheckedChange={(next) =>
                patchStyle(
                  next === true
                    ? { radiusLinked: true }
                    : {
                        radiusLinked: false,
                        radiusTopLeft: style.radius,
                        radiusTopRight: style.radius,
                        radiusBottomRight: style.radius,
                        radiusBottomLeft: style.radius,
                      }
                )
              }
            />
            <FieldLabel>Link corners</FieldLabel>
          </Field>
          {style.radiusLinked ? (
            <NumberField
              id="node-radius"
              label="Corner radius"
              value={style.radius}
              onChange={patchRadius}
            />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                id="node-radius-tl"
                label="Top left"
                value={style.radiusTopLeft}
                onChange={(radiusTopLeft) => patchStyle({ radiusTopLeft })}
              />
              <NumberField
                id="node-radius-tr"
                label="Top right"
                value={style.radiusTopRight}
                onChange={(radiusTopRight) => patchStyle({ radiusTopRight })}
              />
              <NumberField
                id="node-radius-bl"
                label="Bottom left"
                value={style.radiusBottomLeft}
                onChange={(radiusBottomLeft) =>
                  patchStyle({ radiusBottomLeft })
                }
              />
              <NumberField
                id="node-radius-br"
                label="Bottom right"
                value={style.radiusBottomRight}
                onChange={(radiusBottomRight) =>
                  patchStyle({ radiusBottomRight })
                }
              />
            </div>
          )}
        </>
      ) : null}
      <Field orientation="horizontal">
        <Checkbox
          checked={
            style.shadowBlur > 0 || style.shadowX !== 0 || style.shadowY !== 0
          }
          onCheckedChange={(next) =>
            patchStyle(
              next === true
                ? {
                    shadowX: style.shadowX || 0,
                    shadowY: style.shadowY || 2,
                    shadowBlur: style.shadowBlur || 8,
                    shadowColor:
                      style.shadowColor === "transparent"
                        ? "#00000040"
                        : style.shadowColor,
                  }
                : {
                    shadowX: 0,
                    shadowY: 0,
                    shadowBlur: 0,
                    shadowColor: "transparent",
                  }
            )
          }
        />
        <FieldLabel>Drop shadow</FieldLabel>
      </Field>
      {style.shadowBlur > 0 || style.shadowX !== 0 || style.shadowY !== 0 ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              id="node-shadow-x"
              label="Shadow X"
              value={style.shadowX}
              onChange={(shadowX) => patchStyle({ shadowX })}
            />
            <NumberField
              id="node-shadow-y"
              label="Shadow Y"
              value={style.shadowY}
              onChange={(shadowY) => patchStyle({ shadowY })}
            />
          </div>
          <NumberField
            id="node-shadow-blur"
            label="Shadow blur"
            value={style.shadowBlur}
            onChange={(shadowBlur) =>
              patchStyle({ shadowBlur: Math.max(shadowBlur, 0) })
            }
          />
          <Field>
            <FieldLabel htmlFor="node-shadow-color">Shadow color</FieldLabel>
            <Input
              id="node-shadow-color"
              type="color"
              value={
                style.shadowColor.startsWith("#")
                  ? style.shadowColor.slice(0, 7)
                  : "#000000"
              }
              onChange={(event) =>
                patchStyle({ shadowColor: event.target.value })
              }
            />
          </Field>
        </>
      ) : null}
    </>
  )
}

function NumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
      />
    </Field>
  )
}
