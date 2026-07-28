import antfu from '@antfu/eslint-config'

export default antfu({
  ignores: ['.pnpm-store', 'dist', 'node_modules'],
  typescript: true,
})
