interface SegmentedProps<T extends string | number | null> {
  options: readonly T[]
  value: T
  onChange: (option: T) => void
  label: (option: T) => string
  /** The id of the visible text naming the choice. */
  labelledBy: string
  /** Each option's own language, where it names itself in one. */
  lang?: (option: T) => string
  /** Tighter buttons, for a row with more options than the drawer's width holds at full size. */
  dense?: boolean
}

/** The all-options-visible choice styled by `.segmented` in `index.css`. */
function Segmented<T extends string | number | null>({
  options,
  value,
  onChange,
  label,
  labelledBy,
  lang,
  dense,
}: SegmentedProps<T>) {
  return (
    <div className={dense ? 'segmented is-dense' : 'segmented'} role="group" aria-labelledby={labelledBy}>
      {options.map((option) => (
        <button
          key={String(option)}
          type="button"
          lang={lang?.(option)}
          className={option === value ? 'is-active' : ''}
          aria-pressed={option === value}
          onClick={() => {
            if (option !== value) onChange(option)
          }}
        >
          {label(option)}
        </button>
      ))}
    </div>
  )
}

export default Segmented
