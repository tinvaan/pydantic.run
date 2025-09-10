import { createLogger, defineConfig } from 'vite'
// vite-plugin-monaco-editor-esm avoids a warning from monaco about workers not working
import monacoEditorEsmPlugin from 'vite-plugin-monaco-editor-esm'
import solidPlugin from 'vite-plugin-solid'
import { viteStaticCopy } from 'vite-plugin-static-copy'

const customLogger = createLogger()
const loggerWarn = customLogger.warn

customLogger.warn = (msg, options) => {
  // ignore warnings from pyodide
  if (!msg.includes('has been externalized for browser compatibility')) {
    loggerWarn(msg, options)
  }
}

export default defineConfig({
  plugins: [
    monacoEditorEsmPlugin({
      languageWorkers: ['editorWorkerService'],
    }),
    solidPlugin(),
    viteStaticCopy({
      targets: [
        {
          src: '../../examples',
          dest: '.'
        }
      ]
    })
  ],
  worker: {
    format: 'es',
  },
  build: {
    chunkSizeWarningLimit: 5000,
    sourcemap: true,
    rollupOptions: {
      input: {
        main: './index.html',
        embed: './src/embed/embed.html',
      },
    },
  },
  customLogger,
  server: {
    fs: {
      allow: ['..', '../..'] // Allow serving files from parent directories
    }
  },
  publicDir: 'public'
})
