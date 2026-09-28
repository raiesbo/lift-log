import './FigureSummary.css'

export interface Figure {
  term: string
  value: string
  /** Where the figure came from — the day it was set. */
  note?: string
}

/** A chart's headline readings, above the picture: the value in ink and its provenance under it. */
function FigureSummary({ figures }: { figures: Figure[] }) {
  return (
    <dl className="figure-summary">
      {figures.map((figure) => (
        <div key={figure.term}>
          <dt className="stencil">{figure.term}</dt>
          <dd>
            <span className="figure-summary-value">{figure.value}</span>
            {figure.note !== undefined && <span className="figure-summary-note">{figure.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default FigureSummary
