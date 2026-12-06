import { Component } from 'react'
import './ErrorBoundary.css'

// Catches render errors anywhere below it and shows a friendly page instead
// of a blank screen. Sits outside the router, so it uses plain <a> links.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Tajwiz crashed:', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="error-page">
        <div className="error-card">
          <h1 className="error-title">Something went wrong</h1>
          <p className="error-sub">
            Tajwiz hit an unexpected error. Reloading usually fixes it. If it keeps
            happening, please open an issue on GitHub.
          </p>
          <div className="error-actions">
            <button className="error-btn" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a className="error-link" href="/">Back to home</a>
          </div>
          <a
            className="error-link"
            href="https://github.com/mahir-b0/tajwiz/issues"
            target="_blank"
            rel="noopener noreferrer"
          >
            Report a problem
          </a>
        </div>
      </main>
    )
  }
}
