'use client'

import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { appMenu, appMenuItem } from '@/components/app/chrome'

export type BoardOption = { value: string; label: string; detail?: string }

export default function BoardPicker({
  selected,
  options,
  allDetail,
  selectedDetail,
  onChange,
}: {
  selected: string[]
  options: BoardOption[]
  allDetail?: string
  selectedDetail?: string
  onChange: (next: string[]) => void
}) {
  const selectedSet = new Set(selected)
  const single = selected.length === 1 ? options.find((option) => option.value === selected[0]) : null
  const triggerLabel =
    selected.length === 0 ? 'All boards' : single ? single.label : `${selected.length} boards`
  const triggerDetail =
    selected.length === 0 ? allDetail : single ? single.detail : selectedDetail

  function toggle(id: string) {
    if (selectedSet.has(id)) {
      onChange(selected.filter((value) => value !== id))
      return
    }
    onChange([...selected, id])
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Board: ${triggerLabel}`}
          className="flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-[8px] border border-mk-line bg-mk-canvas px-3 text-left text-[13px] text-mk-ink transition-colors hover:bg-mk-raised focus:border-mk-accent focus:outline-none data-[state=open]:border-mk-accent sm:w-60"
        >
          <span className="min-w-0 truncate">
            {triggerLabel}
            {triggerDetail ? <span className="text-mk-ink-subtle"> · {triggerDetail}</span> : null}
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-mk-ink-subtle" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className={`${appMenu} z-[70] max-h-[min(22rem,var(--radix-dropdown-menu-content-available-height))] w-[var(--radix-dropdown-menu-trigger-width)] min-w-[15rem] overflow-y-auto`}
      >
        <DropdownMenuPrimitive.CheckboxItem
          checked={selected.length === 0}
          onCheckedChange={() => onChange([])}
          className={`${appMenuItem} justify-between gap-3`}
        >
          <span className="min-w-0 truncate">
            All boards
            {allDetail ? <span className="text-mk-ink-subtle"> · {allDetail}</span> : null}
          </span>
          <DropdownMenuPrimitive.ItemIndicator>
            <Check className="h-3.5 w-3.5 text-mk-accent" aria-hidden />
          </DropdownMenuPrimitive.ItemIndicator>
        </DropdownMenuPrimitive.CheckboxItem>
        {options.length > 0 ? <div className="my-1 border-b border-mk-line" role="separator" /> : null}
        {options.map((option) => {
          const checked = selectedSet.has(option.value)
          return (
            <DropdownMenuPrimitive.CheckboxItem
              key={option.value}
              checked={checked}
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={() => toggle(option.value)}
              className={`${appMenuItem} gap-2.5`}
            >
              <span
                aria-hidden
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                  checked
                    ? 'border-mk-accent bg-mk-accent text-mk-on-accent'
                    : 'border-mk-line-strong bg-mk-canvas'
                }`}
              >
                {checked ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : null}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {option.label}
                {option.detail ? <span className="text-mk-ink-subtle"> · {option.detail}</span> : null}
              </span>
            </DropdownMenuPrimitive.CheckboxItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
