import './Spinner.css'

export function Spinner() {
  return (
    <div className="spinner-wrap">
      <div className="spinner" />
      <p className="spinner-text">Loading listings...</p>
    </div>
  )
}