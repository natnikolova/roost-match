import { Component, type ReactNode } from 'react'

/** Shown in place of everything if a screen fails, because React would otherwise leave the page blank. */
export class CrashScreen extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false }

  static getDerivedStateFromError() {
    return { crashed: true }
  }

  render() {
    if (!this.state.crashed) return this.props.children
    return (
      <main className="grid min-h-screen place-items-center p-5">
        <div role="alert" className="paper pointer-events-auto max-w-xl p-6">
          <h1 className="font-display text-3xl leading-none font-bold">Something went wrong in the app</h1>
          <p className="mt-3">
            Your files haven't been changed. Reload the page and select them again. If it keeps
            happening with the same files, there may be something in them that the app can't handle.
          </p>
          <button type="button" className="button button-main mt-4" onClick={() => location.reload()}>
            Reload the page
          </button>
        </div>
      </main>
    )
  }
}
