import { createSignal, onMount, Show } from 'solid-js'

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

export default function Embed() {
  const [status, setStatus] = createSignal<string | null>(null)
  const [running, setRunning] = createSignal(false)
  const [installed, setInstalled] = createSignal('')
  const [outputHtml, setOutputHtml] = createSignal('')
  const [versions, setVersions] = createSignal<Versions | null>(null)
  const [config, setConfig] = createSignal<EmbedConfig>({})
  const [showOutput, setShowOutput] = createSignal(false)
  const [showScrollHint, setShowScrollHint] = createSignal(false)
  const [isMobile, setIsMobile] = createSignal(false)
  
  let terminalOutput = ''
  let worker: Worker
  let outputRef!: HTMLPreElement
  let footerRef: HTMLElement | undefined
  let instanceId: string | null = null

  onMount(async () => {
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)

    // Parse URL parameters for embed configuration
    const params = new URLSearchParams(window.location.search)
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
        window.parent.postMessage({ type: 'pydantic-run:complete', output: terminalOutput, instanceId }, '*')
      } else {
        setVersions(data as Versions)
      }

      if (newTerminalOutput) {
        const escapedOutput = escapeHTML(terminalOutput)
        let terminalHtml = replaceAnsiLinks(escapedOutput)
        terminalHtml = ansiConverter.toHtml(terminalHtml)
        setOutputHtml(terminalHtml)
        if (outputRef) {
          outputRef.scrollTop = outputRef.scrollHeight
        }
        window.parent.postMessage({ type: 'pydantic-run:output', output: terminalOutput, instanceId }, '*')
      }
    }

    // Listen for messages from parent window
    window.addEventListener('message', (event) => {
      if (event.data.instanceId !== instanceId) return
      
      if (event.data.type === 'pydantic-run:run') {
        runCode(event.data.files || getCurrentFiles())
      } else if (event.data.type === 'pydantic-run:setCode') {
        window.dispatchEvent(new CustomEvent('setEditorCode', { detail: event.data.code }))
      } else if (event.data.type === 'pydantic-run:getCode') {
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

    // Show scroll hint on mobile
    if (isMobile() && embedConfig.toggleConsole) {
      setShowScrollHint(true)
      setTimeout(() => setShowScrollHint(false), 5000)
    }
  })

  async function runCode(files: CodeFile[]) {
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
    return []
  }

  function toggleOutput() {
    setShowOutput(!showOutput())
  }

  // Apply container classes based on config
  const containerClasses = () => {
    const classes = ['embed-container']
    if (config().theme === 'light') classes.push('light-theme')
    if (config().hideButtons) classes.push('hide-buttons')
    if (config().readOnly) classes.push('read-only')
    return classes.join(' ')
  }

  const contentClasses = () => {
    const classes = ['embed-content']
    if (!showOutput()) classes.push('output-hidden')
    if (isMobile()) classes.push('mobile')
    return classes.join(' ')
  }

  return (
    <main class={containerClasses()}>
      <Show when={!config().hideHeader}>
        <header class="embed-header">
          <h1>pydantic.run</h1>
        </header>
      </Show>

      <section class={contentClasses()}>
        {/* Editor Panel */}
        <div class="editor-panel">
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
        </div>

        {/* Output Panel */}
        <Show when={showOutput()}>
          <div class="output-panel">
            <Show when={status()}>
              <div class="status">
                {status()}
              </div>
            </Show>
            <Show when={installed()}>
              <div class="installed">
                {installed()}
              </div>
            </Show>
            <pre 
              ref={outputRef}
              class="output"
              innerHTML={outputHtml()}
            />
            <Show when={!config().hideVersions && versions()}>
              <div class="versions">
                <a
                  href={`https://www.python.org/downloads/release/python-${versions()!.python.replace(/\./g, '')}/`}
                  target="_blank"
                >
                  Python {versions()!.python}
                </a>
                {', '}
                <a
                  href={`https://pyodide.org/en/stable/project/changelog.html#version-${versions()!.pyodide.replace(/\./g, '-')}`}
                  target="_blank"
                >
                  Pyodide {versions()!.pyodide}
                </a>
              </div>
            </Show>
          </div>
        </Show>
      </section>

      {/* Mobile Scroll Hint */}
      <Show when={showScrollHint()}>
        <div class="scroll-hint">
          ← Swipe for buttons →
        </div>
      </Show>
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
    (_, url, text) => `<a href="${url}" target="_blank" class="terminal-link">${text}</a>`,
  )
}