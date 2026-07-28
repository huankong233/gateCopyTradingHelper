import { defineConfig } from 'vite'
import monkey from 'vite-plugin-monkey'

export default defineConfig({
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        'name': 'Gate Copy Trading Helper',
        'namespace': 'https://github.com/huankong233/gateCopyTradingHelper',
        'version': '0.1.1',
        'description':
          'Enhance the Gate copy-trading interface with calculation tools.',
        'author': 'huankong233',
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
