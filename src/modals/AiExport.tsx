import { useRef, useState } from 'react'
import { serializeLayoutForPersistence, useStore } from '../store'
import { guideURL, makeAiPackage, onlinePrompt } from '../utils/aiExport'
import { downloadFile } from '../utils/download'
import './AiExport.css'

export default function AiExport({ onDownload }: { onDownload: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const prompt = useRef<HTMLParagraphElement>(null)
  const [copyState, setCopyState] = useState<'ready' | 'copied' | 'manual'>('ready')
  const [zipError, setZipError] = useState(false)
  const hasLayout = useStore(s => s.placements.length > 0 || s.beamPaths.length > 0)

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(onlinePrompt)
      setCopyState('copied')
    } catch {
      if (prompt.current) window.getSelection()?.selectAllChildren(prompt.current)
      setCopyState('manual')
    }
  }

  function downloadZip() {
    setZipError(false)
    try {
      const layout = serializeLayoutForPersistence(useStore.getState())
      downloadFile(makeAiPackage(layout), 'labtools-blender.zip')
    } catch {
      setZipError(true)
    }
  }

  return (
    <>
      <button type="button" className="ai-trigger" aria-haspopup="dialog"
        onClick={() => {
          setCopyState('ready')
          setZipError(false)
          dialog.current?.showModal()
        }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2 22 7.5V17L12 22 2 17V7.5Z M2 7.5 12 13 22 7.5 M12 13V22"/>
        </svg>
        Generate with AI
      </button>
      <dialog className="ai-export" ref={dialog} aria-labelledby="ai-title"
        onKeyDown={event => event.stopPropagation()}
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}>
        <div className="ai-body">
          <header>
            <h2 id="ai-title">Build a Blender model</h2>
            <button className="ai-close" type="button" aria-label="Close"
              onClick={() => dialog.current?.close()}>
              <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor"
                strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15"/>
              </svg>
            </button>
          </header>
          <p>Use an AI agent that can run Blender. LabTools prepares your files locally.</p>
          <ol>
            <li>
              <div className="ai-row">
                <h3>Save your layout</h3>
                <button type="button" className="ai-action" disabled={!hasLayout} onClick={onDownload}>Download JSON</button>
              </div>
              {!hasLayout && <p>Add a component or beam path to enable downloads.</p>}
            </li>
            <li>
              <div className="ai-row">
                <h3>Copy the prompt</h3>
                <button type="button" className="ai-action" aria-live="polite" onClick={copyPrompt}>
                  {copyState === 'copied' ? 'Copied ✓' : 'Copy prompt'}
                </button>
              </div>
              <p className="ai-prompt" ref={prompt} dir="ltr">{onlinePrompt}</p>
              {copyState === 'manual' && <p role="status">Copy the selected prompt manually.</p>}
            </li>
            <li>
              <h3>Attach the JSON and paste the prompt</h3>
              <p>Specify your beam height and mounting constraints. Review the JSON before sharing. It can include notes and unused custom parts.</p>
            </li>
          </ol>
          <a href={guideURL} target="_blank" rel="noopener noreferrer">Read the Blender instructions ↗</a>
          <footer>
            <div>
              <h3>Agent can’t open links?</h3>
              <p>The ZIP includes your JSON, guides, prompt and a Python checker.</p>
            </div>
            <button type="button" className="ai-action" disabled={!hasLayout} onClick={downloadZip}>Download AI package</button>
          </footer>
          {zipError && <p role="alert">Couldn’t create the ZIP. Download the JSON and open the instructions above.</p>}
        </div>
      </dialog>
    </>
  )
}
