# Gate Copy Trading Helper

通过油猴脚本增强 Gate 交易所跟单页面，为后续的仓位、收益和风险计算功能提供基础。

## 开发

要求 Node.js 20+ 与 pnpm 10+。

```bash
pnpm install
pnpm dev
```

开发服务器启动后，按照终端提示安装开发版油猴脚本。修改源码时，已安装的开发脚本会加载最新内容。

## 命令

- `pnpm dev`：启动本地开发环境
- `pnpm build`：构建可安装的油猴脚本
- `pnpm lint`：执行 ESLint 检查
- `pnpm typecheck`：执行 TypeScript 类型检查
- `pnpm test`：执行 CFD 与合约保证金回归测试
- `pnpm check`：依次执行 lint、类型检查、测试和构建

生产构建产物位于 `dist/gate-copy-trading-helper.user.js`。

## 目录

```text
src/
  main.ts       油猴脚本入口与页面生命周期
  style.css     注入页面的基础样式
vite.config.ts  油猴元数据与构建配置
```
