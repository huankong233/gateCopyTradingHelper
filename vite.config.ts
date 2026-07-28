import { defineConfig } from 'vite'
import monkey from 'vite-plugin-monkey'

export default defineConfig({
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        'name': 'Gate Following Calculator',
        'namespace': 'https://github.com/gate-following-calc',
        'version': '0.1.0',
        'description': 'Enhance the Gate copy-trading interface with calculation tools.',
        'author': 'gate-following-calc contributors',
        'match': ['https://www.gate.com/*', 'https://www.gate.io/*'],
        'grant': 'none',
        'run-at': 'document-start',
      },
      build: {
        fileName: 'gate-following-calc.user.js',
      },
    }),
  ],
})
