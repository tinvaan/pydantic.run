import { createSignal, onMount } from 'solid-js'

import Convert from 'ansi-to-html'
import Editor from '../editor'
import type { CodeFile, RunCode, Versions, WorkerResponse } from '../types'
import Worker from '../worker?worker'

const decoder = new TextDecoder()
const ansiConverter = new Convert({ colors: { 1: '#CE9178', 4: '#569CFF', 5: '#F00' } })

interface EmbedConfig {
  hideHeader?: boolean
  hideVersions?: boolean
  hideButtons?: boolean
  autoRun?: boolean
  theme?: 'light' | 'dark'
  initialCode?: string
  height?: string
  readOnly?: boolean
  toggleConsole?: boolean
}

export default function EmbedApp() {
  const [status, setStatus] = createSignal<string | null>(null)
  const [running, setRunning] = createSignal(false)
  const [installed, setInstalled] = createSignal('')
  const [outputHtml, setOutputHtml] = createSignal('')
  const [versions, setVersions] = createSignal<Versions | null>(null)
  const [config, setConfig] = createSignal<EmbedConfig>({})
  const [showOutput, setShowOutput] = createSignal(false)
  const [showScrollHint, setShowScrollHint] = createSignal(false)
  let terminalOutput = ''
  let worker: Worker
  let outputRef!: HTMLPreElement
  let footerRef: HTMLElement | undefined
  let instanceId: string | null = null

  onMount(async () => {
    // Parse URL parameters for embed configuration
    const params = new URLSearchParams(window.location.search)

    // Get instance ID from URL params
    instanceId = params.get('instanceId')

    const embedConfig: EmbedConfig = {
      hideHeader: params.get('hideHeader') === 'true',
      hideVersions: params.get('hideVersions') === 'true',
      hideButtons: params.get('hideButtons') === 'true',
      autoRun: params.get('autoRun') === 'true',
      theme: (params.get('theme') as 'light' | 'dark') || 'dark',
      initialCode: params.get('code') ? decodeURIComponent(params.get('code')!) : undefined,
      height: params.get('height') || '600px',
      readOnly: params.get('readOnly') === 'true',
      toggleConsole: params.get('toggleConsole') === 'true',
    }
    setConfig(embedConfig)

    // Set initial output visibility
    setShowOutput(!embedConfig.toggleConsole)

    // Apply theme
    if (embedConfig.theme === 'light') {
      document.documentElement.classList.add('light-theme')
    }

    // Initialize worker
    worker = new Worker()
    worker.onmessage = ({ data }: { data: WorkerResponse }) => {
      let newTerminalOutput = false
      if (data.kind == 'print') {
        newTerminalOutput = true
        for (const chunk of data.data) {
          terminalOutput += decoder.decode(chunk)
        }
      } else if (data.kind == 'status') {
        setStatus(data.message)
      } else if (data.kind == 'error') {
        newTerminalOutput = true
        terminalOutput += data.message
      } else if (data.kind == 'installed') {
        setInstalled(data.message.length > 0 ? `Installed dependencies: ${data.message}` : '')
      } else if (data.kind == 'end') {
        setRunning(false)
        // Send completion message to parent
        window.parent.postMessage({ type: 'pydantic-run:complete', output: terminalOutput, instanceId }, '*')
      } else {
        setVersions(data as Versions)
      }

      if (newTerminalOutput) {
        const escapedOutput = escapeHTML(terminalOutput)
        let terminalHtml = replaceAnsiLinks(escapedOutput)
        terminalHtml = ansiConverter.toHtml(terminalHtml)
        setOutputHtml(terminalHtml)
        outputRef.scrollTop = outputRef.scrollHeight

        // Send output update to parent
        window.parent.postMessage({ type: 'pydantic-run:output', output: terminalOutput, instanceId }, '*')
      }
    }

    // Listen for messages from parent window
    window.addEventListener('message', (event) => {
      // Only respond to messages with matching instance ID
      if (event.data.instanceId !== instanceId) {
        return
      }

      if (event.data.type === 'pydantic-run:run') {
        runCode(event.data.files || getCurrentFiles())
      } else if (event.data.type === 'pydantic-run:setCode') {
        // This will be handled by the editor component
        window.dispatchEvent(new CustomEvent('setEditorCode', { detail: event.data.code }))
      } else if (event.data.type === 'pydantic-run:getCode') {
        // Get current code from editor
        window.dispatchEvent(new CustomEvent('getEditorCode'))
      }
    })

    // Auto-run if configured
    if (embedConfig.autoRun && embedConfig.initialCode) {
      setTimeout(() => {
        runCode([{ name: 'main.py', content: embedConfig.initialCode!, activeIndex: 1 }])
      }, 1000)
    }

    // Send ready message to parent
    window.parent.postMessage({ type: 'pydantic-run:ready', instanceId }, '*')

    // Check if on mobile and show scroll hint
    if (window.innerWidth <= 768) {
      setShowScrollHint(true)
      setTimeout(() => setShowScrollHint(false), 5000)
    }

    // Handle window resize
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 768 && footerRef) {
        // Check if footer has horizontal scroll
        if (footerRef.scrollWidth > footerRef.clientWidth) {
          setShowScrollHint(true)
          setTimeout(() => setShowScrollHint(false), 3000)
        }
      }
    })
  })

  async function runCode(files: CodeFile[]) {
    // Show output panel when code is run
    if (config().toggleConsole) {
      setShowOutput(true)
    }
    setRunning(true)
    setStatus('Starting Python...')
    setInstalled('')
    setOutputHtml('')
    terminalOutput = ''
    worker!.postMessage({ files } as RunCode)
  }

  function getCurrentFiles(): CodeFile[] {
    // This will be implemented to get current editor files
    return []
  }

  function toggleOutput() {
    setShowOutput(!showOutput())
  }

  return (
    <main class="embed-container" style={{ height: config().height }}>
      {!config().hideHeader && (
        <header class="embed-header">
          <h1>pydantic.run</h1>
        </header>
      )}
      <section class={`embed-content ${showOutput() ? '' : 'output-hidden'}`}>
        <Editor 
          runCode={runCode} 
          running={running()} 
          embed={true}
          embedConfig={config()}
          showOutput={showOutput()}
          toggleOutput={toggleOutput}
          footerRef={(el) => { footerRef = el }}
          instanceId={instanceId}
        />
        {showOutput() && (
          <div class="col output-panel">
            <div class="status my-5">{status() || <>&nbsp;</>}</div>
            <div class="installed">{installed()}</div>
            <pre class="output" innerHTML={outputHtml()} ref={outputRef}></pre>
            {!config().hideVersions && <Versions versions={versions()} />}
          </div>
        )}
      </section>
      {showScrollHint() && (
        <div class="scroll-hint">
          ← Swipe for buttons →
        </div>
      )}
    </main>
  )
}

const escapeEl = document.createElement('textarea')
function escapeHTML(html: string): string {
  escapeEl.textContent = html
  return escapeEl.innerHTML
}

function replaceAnsiLinks(terminalOutput: string): string {
  return terminalOutput.replace(
    /\x1B]8;id=\d+;(.+?)\x1B\\(?:\x1B\[\d+;\d+m)?(.+?)(?:\x1B\[0m)?\x1B]8;;\x1B\\/g,
    (_, url, text) => `<a href="${url}" target="_blank">${text}</a>`,
  )
}

function Versions(props: { versions: Versions | null }) {
  return (
    <div class="status text-right smaller">
      {props.versions && (
        <>
          <a
            href={`https://www.python.org/downloads/release/python-${props.versions.python.replace(/\./g, '')}/`}
            target="_blank"
          >
            Python {props.versions.python}
          </a>
          ,{' '}
          <a
            href={`https://pyodide.org/en/stable/project/changelog.html#version-${props.versions.pyodide.replace(/\./g, '-')}`}
            target="_blank"
          >
            Pyodide {props.versions.pyodide}
          </a>
        </>
      )}
    </div>
  )
}