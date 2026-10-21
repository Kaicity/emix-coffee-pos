/* eslint-disable max-lines */
'use client'

import React, { type FC, useState, useEffect, useRef, useMemo, JSX } from 'react'
import { Button } from './button'
import { Popover, PopoverContent, PopoverTrigger } from './popover'
import { Calendar } from './calendar'
import { DateInput } from './date-input'
import { Label } from './label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from './select'
import { Switch } from './switch'
import { cn } from '@/lib/utils'
import { Calendar as CalendarIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react'

export interface DateRange {
  from: Date
  to: Date | undefined
}

export interface DateRangePickerProps {
  /** Click handler for applying the updates from DateRangePicker. */
  onUpdate?: (values: { range: DateRange; rangeCompare?: DateRange }) => void
  /** Initial value for start date */
  initialDateFrom?: Date | string
  /** Initial value for end date */
  initialDateTo?: Date | string
  /** Initial value for start date for compare */
  initialCompareFrom?: Date | string
  /** Initial value for end date for compare */
  initialCompareTo?: Date | string
  /** Alignment of popover */
  align?: 'start' | 'center' | 'end'
  /** Option for locale */
  locale?: string
  /** Option for showing compare feature (default false) */
  showCompare?: boolean
  /** Custom placeholder text when no date selected */
  placeholder?: string
  /** Custom trigger button className */
  triggerClassName?: string
  /** Button size */
  size?: 'default' | 'sm' | 'lg'
}

const formatDate = (date: Date, locale: string = 'vi-VN'): string => {
  return date.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const getDateAdjustedForTimezone = (dateInput: Date | string): Date => {
  if (typeof dateInput === 'string') {
    if (dateInput.includes('T')) {
      return new Date(dateInput)
    }
    const parts = dateInput.split('-').map((part) => parseInt(part, 10))
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
      return new Date(parts[0], parts[1] - 1, parts[2])
    }
    return new Date(dateInput)
  }
  return dateInput
}

interface Preset {
  name: string
  label: string
}

// Define presets in Vietnamese
const PRESETS: Preset[] = [
  { name: 'today', label: 'Hôm nay' },
  { name: 'yesterday', label: 'Hôm qua' },
  { name: 'last7', label: '7 ngày qua' },
  { name: 'last14', label: '14 ngày qua' },
  { name: 'last30', label: '30 ngày qua' },
  { name: 'thisWeek', label: 'Tuần này' },
  { name: 'lastWeek', label: 'Tuần trước' },
  { name: 'thisMonth', label: 'Tháng này' },
  { name: 'lastMonth', label: 'Tháng trước' }
]

function getPresetRange(presetName: string): DateRange {
  const preset = PRESETS.find(({ name }) => name === presetName)
  if (!preset) throw new Error(`Unknown date range preset: ${presetName}`)
  const from = new Date()
  const to = new Date()

  switch (preset.name) {
    case 'today':
      from.setHours(0, 0, 0, 0)
      to.setHours(23, 59, 59, 999)
      break
    case 'yesterday':
      from.setDate(from.getDate() - 1)
      from.setHours(0, 0, 0, 0)
      to.setDate(to.getDate() - 1)
      to.setHours(23, 59, 59, 999)
      break
    case 'last7':
      from.setDate(from.getDate() - 6)
      from.setHours(0, 0, 0, 0)
      to.setHours(23, 59, 59, 999)
      break
    case 'last14':
      from.setDate(from.getDate() - 13)
      from.setHours(0, 0, 0, 0)
      to.setHours(23, 59, 59, 999)
      break
    case 'last30':
      from.setDate(from.getDate() - 29)
      from.setHours(0, 0, 0, 0)
      to.setHours(23, 59, 59, 999)
      break
    case 'thisWeek': {
      const dayOfWeek = from.getDay()
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
      from.setDate(from.getDate() + diffToMonday)
      from.setHours(0, 0, 0, 0)
      to.setTime(from.getTime())
      to.setDate(from.getDate() + 6)
      to.setHours(23, 59, 59, 999)
      break
    }
    case 'lastWeek': {
      const dayOfWeek = from.getDay()
      const diffToMonday = (dayOfWeek === 0 ? -6 : 1 - dayOfWeek) - 7
      from.setDate(from.getDate() + diffToMonday)
      from.setHours(0, 0, 0, 0)
      to.setTime(from.getTime())
      to.setDate(from.getDate() + 6)
      to.setHours(23, 59, 59, 999)
      break
    }
    case 'thisMonth':
      from.setDate(1)
      from.setHours(0, 0, 0, 0)
      to.setMonth(to.getMonth() + 1, 0)
      to.setHours(23, 59, 59, 999)
      break
    case 'lastMonth':
      from.setDate(1)
      from.setMonth(from.getMonth() - 1)
      from.setHours(0, 0, 0, 0)
      to.setDate(1)
      to.setDate(0)
      to.setHours(23, 59, 59, 999)
      break
  }

  return { from, to }
}

/** The DateRangePicker component allows a user to select a range of dates */
export const DateRangePicker: FC<DateRangePickerProps> & {
  filePath?: string
} = ({
  initialDateFrom,
  initialDateTo,
  initialCompareFrom,
  initialCompareTo,
  onUpdate,
  align = 'end',
  locale = 'vi-VN',
  showCompare = false,
  placeholder = 'Chọn khoảng thời gian',
  triggerClassName,
  size = 'default'
}): JSX.Element => {
    const [isOpen, setIsOpen] = useState(false)

    // Initialize state lazily once to avoid recreation on every render
    const [range, setRange] = useState<DateRange>(() => {
      const f = initialDateFrom
        ? getDateAdjustedForTimezone(initialDateFrom)
        : new Date(new Date().setHours(0, 0, 0, 0))
      const t = initialDateTo
        ? getDateAdjustedForTimezone(initialDateTo)
        : f
      return { from: f, to: t }
    })

    const [rangeCompare, setRangeCompare] = useState<DateRange | undefined>(() => {
      if (!initialCompareFrom) return undefined
      const cf = getDateAdjustedForTimezone(initialCompareFrom)
      const ct = initialCompareTo ? getDateAdjustedForTimezone(initialCompareTo) : cf
      return { from: cf, to: ct }
    })

    // Convert incoming props to primitive timestamps to safely compare in dependencies
    const initialFromTime = initialDateFrom
      ? (initialDateFrom instanceof Date ? initialDateFrom.getTime() : new Date(initialDateFrom).getTime())
      : null
    const initialToTime = initialDateTo
      ? (initialDateTo instanceof Date ? initialDateTo.getTime() : new Date(initialDateTo).getTime())
      : null

    // Safely sync range with parent prop updates without infinite loops
    useEffect(() => {
      if (initialFromTime === null) return

      setRange((prev) => {
        const prevFromTime = prev.from.getTime()
        const prevToTime = prev.to ? prev.to.getTime() : prevFromTime
        const targetToTime = initialToTime ?? initialFromTime

        if (prevFromTime === initialFromTime && prevToTime === targetToTime) {
          return prev // Same values, keep reference to prevent re-render loop
        }

        const newFrom = getDateAdjustedForTimezone(initialDateFrom!)
        const newTo = initialDateTo ? getDateAdjustedForTimezone(initialDateTo) : newFrom
        return { from: newFrom, to: newTo }
      })
    }, [initialFromTime, initialToTime])

    const initialCompareFromTime = initialCompareFrom
      ? (initialCompareFrom instanceof Date ? initialCompareFrom.getTime() : new Date(initialCompareFrom).getTime())
      : null
    const initialCompareToTime = initialCompareTo
      ? (initialCompareTo instanceof Date ? initialCompareTo.getTime() : new Date(initialCompareTo).getTime())
      : null

    useEffect(() => {
      if (initialCompareFromTime === null) {
        setRangeCompare((prev) => (prev ? undefined : prev))
        return
      }

      setRangeCompare((prev) => {
        const prevFromTime = prev ? prev.from.getTime() : null
        const prevToTime = prev && prev.to ? prev.to.getTime() : prevFromTime
        const targetToTime = initialCompareToTime ?? initialCompareFromTime

        if (prev && prevFromTime === initialCompareFromTime && prevToTime === targetToTime) {
          return prev
        }

        const newFrom = getDateAdjustedForTimezone(initialCompareFrom!)
        const newTo = initialCompareTo ? getDateAdjustedForTimezone(initialCompareTo) : newFrom
        return { from: newFrom, to: newTo }
      })
    }, [initialCompareFromTime, initialCompareToTime])

    // Refs to store the values of range and rangeCompare when the date picker is opened
    const openedRangeRef = useRef<DateRange | undefined>(undefined)
    const openedRangeCompareRef = useRef<DateRange | undefined>(undefined)

    const [isSmallScreen, setIsSmallScreen] = useState(false)

    useEffect(() => {
      setIsSmallScreen(window.innerWidth < 960)
      const handleResize = (): void => {
        setIsSmallScreen(window.innerWidth < 960)
      }

      window.addEventListener('resize', handleResize)
      return () => {
        window.removeEventListener('resize', handleResize)
      }
    }, [])

    // Derive selectedPreset with useMemo instead of useState + useEffect
    const selectedPreset = useMemo<string | undefined>(() => {
      const normalizedRangeFrom = new Date(range.from)
      normalizedRangeFrom.setHours(0, 0, 0, 0)
      const normalizedRangeTo = new Date(range.to ?? range.from)
      normalizedRangeTo.setHours(0, 0, 0, 0)

      for (const preset of PRESETS) {
        const presetRange = getPresetRange(preset.name)
        const normalizedPresetFrom = new Date(presetRange.from)
        normalizedPresetFrom.setHours(0, 0, 0, 0)
        const normalizedPresetTo = new Date(presetRange.to ?? presetRange.from)
        normalizedPresetTo.setHours(0, 0, 0, 0)

        if (
          normalizedRangeFrom.getTime() === normalizedPresetFrom.getTime() &&
          normalizedRangeTo.getTime() === normalizedPresetTo.getTime()
        ) {
          return preset.name
        }
      }
      return undefined
    }, [range.from, range.to])

    const setPreset = (preset: string): void => {
      const newRange = getPresetRange(preset)
      setRange(newRange)
      if (rangeCompare) {
        const newRangeCompare = {
          from: new Date(
            newRange.from.getFullYear() - 1,
            newRange.from.getMonth(),
            newRange.from.getDate()
          ),
          to: newRange.to
            ? new Date(
              newRange.to.getFullYear() - 1,
              newRange.to.getMonth(),
              newRange.to.getDate()
            )
            : undefined
        }
        setRangeCompare(newRangeCompare)
      }
    }

    const resetValues = (): void => {
      const f = initialDateFrom
        ? getDateAdjustedForTimezone(initialDateFrom)
        : new Date(new Date().setHours(0, 0, 0, 0))
      const t = initialDateTo
        ? getDateAdjustedForTimezone(initialDateTo)
        : f
      setRange({ from: f, to: t })

      if (initialCompareFrom) {
        const cf = getDateAdjustedForTimezone(initialCompareFrom)
        const ct = initialCompareTo ? getDateAdjustedForTimezone(initialCompareTo) : cf
        setRangeCompare({ from: cf, to: ct })
      } else {
        setRangeCompare(undefined)
      }
    }

    const PresetButton = ({
      preset,
      label,
      isSelected
    }: {
      preset: string
      label: string
      isSelected: boolean
    }): JSX.Element => (
      <Button
        className={cn(
          'w-full justify-start text-xs font-semibold h-8 rounded-lg',
          isSelected ? 'bg-amber-100 text-amber-900 pointer-events-none hover:bg-amber-100' : 'text-stone-700 hover:bg-stone-100'
        )}
        variant="ghost"
        onClick={() => {
          setPreset(preset)
        }}
      >
        <span className={cn('mr-2 transition-opacity', isSelected ? 'opacity-100 text-amber-800' : 'opacity-0')}>
          <CheckIcon className="size-3.5" />
        </span>
        {label}
      </Button>
    )

    // Helper function to check if two date ranges are equal
    const areRangesEqual = (a?: DateRange, b?: DateRange): boolean => {
      if (!a || !b) return a === b
      return (
        a.from.getTime() === b.from.getTime() &&
        (!a.to || !b.to || a.to.getTime() === b.to.getTime())
      )
    }

    useEffect(() => {
      if (isOpen) {
        openedRangeRef.current = range
        openedRangeCompareRef.current = rangeCompare
      }
    }, [isOpen])

    return (
      <Popover
        modal={true}
        open={isOpen}
        onOpenChange={(open: boolean) => {
          if (!open) {
            resetValues()
          }
          setIsOpen(open)
        }}
      >
        <PopoverTrigger asChild>
          <Button
            size={size}
            variant="outline"
            className={cn(
              'justify-between text-left font-normal border-stone-200 bg-white hover:bg-stone-50 text-stone-900 rounded-xl shadow-xs transition-colors',
              size === 'sm' && 'h-9 text-xs px-3',
              size === 'default' && 'h-10 text-xs px-3.5',
              size === 'lg' && 'h-11 text-sm px-4',
              triggerClassName
            )}
          >
            <div className="flex items-center gap-2 truncate">
              <CalendarIcon className="size-4 text-amber-700 shrink-0" />
              <div className="truncate">
                {range.from ? (
                  <span className="font-semibold text-stone-800">
                    {formatDate(range.from, locale)}
                    {range.to != null ? ` - ${formatDate(range.to, locale)}` : ''}
                  </span>
                ) : (
                  <span className="text-stone-400">{placeholder}</span>
                )}
                {rangeCompare != null && (
                  <div className="text-[10px] text-stone-500 -mt-0.5 font-medium">
                    so với {formatDate(rangeCompare.from, locale)}
                    {rangeCompare.to != null ? ` - ${formatDate(rangeCompare.to, locale)}` : ''}
                  </div>
                )}
              </div>
            </div>
            <div className="pl-2 text-stone-400 shrink-0">
              {isOpen ? <ChevronUpIcon className="size-4" /> : <ChevronDownIcon className="size-4" />}
            </div>
          </Button>
        </PopoverTrigger>
        <PopoverContent align={align} className="w-auto p-0 rounded-2xl shadow-xl border-stone-200 bg-white overflow-hidden">
          <div className="flex flex-col md:flex-row">
            <div className="flex flex-col p-3 border-b md:border-b-0 md:border-r border-stone-100">
              <div className="flex flex-col sm:flex-row gap-2 px-1 justify-between items-start pb-3">
                {showCompare && (
                  <div className="flex items-center space-x-2 py-1 pr-3">
                    <Switch
                      defaultChecked={Boolean(rangeCompare)}
                      onCheckedChange={(checked: boolean) => {
                        if (checked) {
                          if (!range.to) {
                            setRange({
                              from: range.from,
                              to: range.from
                            })
                          }
                          setRangeCompare({
                            from: new Date(
                              range.from.getFullYear() - 1,
                              range.from.getMonth(),
                              range.from.getDate()
                            ),
                            to: range.to
                              ? new Date(
                                range.to.getFullYear() - 1,
                                range.to.getMonth(),
                                range.to.getDate()
                              )
                              : new Date(
                                range.from.getFullYear() - 1,
                                range.from.getMonth(),
                                range.from.getDate()
                              )
                          })
                        } else {
                          setRangeCompare(undefined)
                        }
                      }}
                      id="compare-mode"
                    />
                    <Label htmlFor="compare-mode" className="text-xs font-semibold text-stone-700 cursor-pointer">
                      So sánh kỳ trước
                    </Label>
                  </div>
                )}
                <div className="flex flex-col gap-2 w-full sm:w-auto">
                  <div className="flex items-center gap-1.5">
                    <DateInput
                      value={range.from}
                      onChange={(date) => {
                        const toDate = range.to == null || date > range.to ? date : range.to
                        setRange((prevRange) => ({
                          ...prevRange,
                          from: date,
                          to: toDate
                        }))
                      }}
                    />
                    <span className="text-stone-400 text-xs font-bold">➔</span>
                    <DateInput
                      value={range.to}
                      onChange={(date) => {
                        const fromDate = date < range.from ? date : range.from
                        setRange((prevRange) => ({
                          ...prevRange,
                          from: fromDate,
                          to: date
                        }))
                      }}
                    />
                  </div>
                  {rangeCompare != null && (
                    <div className="flex items-center gap-1.5 pt-1 border-t border-stone-100">
                      <DateInput
                        value={rangeCompare?.from}
                        onChange={(date) => {
                          if (rangeCompare) {
                            const compareToDate =
                              rangeCompare.to == null || date > rangeCompare.to ? date : rangeCompare.to
                            setRangeCompare((prev) => ({
                              ...prev,
                              from: date,
                              to: compareToDate
                            }))
                          } else {
                            setRangeCompare({
                              from: date,
                              to: new Date()
                            })
                          }
                        }}
                      />
                      <span className="text-stone-400 text-xs font-bold">➔</span>
                      <DateInput
                        value={rangeCompare?.to}
                        onChange={(date) => {
                          if (rangeCompare && rangeCompare.from) {
                            const compareFromDate =
                              date < rangeCompare.from ? date : rangeCompare.from
                            setRangeCompare({
                              ...rangeCompare,
                              from: compareFromDate,
                              to: date
                            })
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {isSmallScreen && (
                <Select defaultValue={selectedPreset} onValueChange={(value) => setPreset(value)}>
                  <SelectTrigger className="w-full mb-3 rounded-xl border-stone-200 text-xs">
                    <SelectValue placeholder="Chọn nhanh khoảng thời gian..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {PRESETS.map((preset) => (
                      <SelectItem key={preset.name} value={preset.name} className="text-xs">
                        {preset.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <div className="flex justify-center">
                <Calendar
                  mode="range"
                  onSelect={(value: { from?: Date; to?: Date } | undefined) => {
                    if (value?.from != null) {
                      setRange({ from: value.from, to: value.to })
                    }
                  }}
                  selected={range}
                  numberOfMonths={isSmallScreen ? 1 : 2}
                  defaultMonth={range.from || new Date()}
                />
              </div>
            </div>

            {!isSmallScreen && (
              <div className="w-[160px] p-3 bg-stone-50/70 flex flex-col justify-between shrink-0">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 px-2 py-1">
                    Chọn Nhanh
                  </p>
                  <div className="space-y-0.5">
                    {PRESETS.map((preset) => (
                      <PresetButton
                        key={preset.name}
                        preset={preset.name}
                        label={preset.label}
                        isSelected={selectedPreset === preset.name}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between gap-2 p-3 bg-stone-50 border-t border-stone-100">
            <Button
              onClick={() => {
                setIsOpen(false)
                resetValues()
              }}
              size="sm"
              variant="ghost"
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 rounded-lg cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              onClick={() => {
                setIsOpen(false)
                if (
                  !areRangesEqual(range, openedRangeRef.current) ||
                  !areRangesEqual(rangeCompare, openedRangeCompareRef.current)
                ) {
                  onUpdate?.({ range, rangeCompare })
                }
              }}
              size="sm"
              className="bg-amber-800 hover:bg-amber-900 text-white font-bold text-xs rounded-lg px-4 shadow-xs cursor-pointer"
            >
              Áp Dụng
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    )
  }

DateRangePicker.displayName = 'DateRangePicker'
