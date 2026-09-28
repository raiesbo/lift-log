import { useT } from '../store/localeStore'

export interface SeriesRow {
  /** Unique within the series. Not the label: a short date carries no year, so a long range repeats one. */
  key: string
  /** The x value, already formatted — a week's start or a day. */
  label: string
  /** The y value with its unit, already formatted. */
  value: string
}

/**
 * A chart's series as a table, for a reader who is not getting the picture.
 *
 * Recharts emits bare SVG with no accessible name, and the only way to read a value off one of
 * these charts is a tooltip that opens on pointer hover. So every chart was silent to a screen
 * reader — and "whether the numbers are moving" is one of the three things PRODUCT.md says this
 * app exists for, which made it the one real hole in an app that names every icon button.
 *
 * The fix is the one `MuscleSplit` already uses on its trough: **the figures are the content and
 * the drawing restates them**, so the chart is marked `aria-hidden` and this carries the numbers.
 * Two representations of one series, and a reader is never read the same number twice.
 */
function SeriesTable({ caption, valueHeading, rows }: { caption: string; valueHeading: string; rows: SeriesRow[] }) {
  const t = useT()
  // Hidden on a wrapper, never on the <table>: a table sizes to its content whatever its width
  // says, so `.sr-only` on it left a full-width table out past the viewport and the whole page
  // scrolled sideways at 320px — by 67px in Spanish.
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t('trends.date')}</th>
            <th scope="col">{valueHeading}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.label}</th>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default SeriesTable
