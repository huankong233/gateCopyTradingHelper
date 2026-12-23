import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- This project uses the built-in Node test runner.
import { test } from 'node:test'
import { runnerImport } from 'vite'

const { module: { parseFuturesAccountInfo, parseTradfiAccountInfo } } = await runnerImport('./src/api/account.ts', { configFile: false })
const { module: { parseFuturesPositionGroups, parseTradfiPositionGroups } } = await runnerImport('./src/api/positions.ts', { configFile: false })
const { module: { getMarginSummary } } = await runnerImport('./src/api/margin.ts', { configFile: false })

function account(extra = {}) {
  return parseFuturesAccountInfo(JSON.stringify({ data: {
    total_account_money_pnl: '600',
    follow_money: '500',
    total_profit: '100',
    ...extra,
  } }))
}

function positions(...rows) {
  return parseFuturesPositionGroups(JSON.stringify({
    data: rows.map(row => ({
      market: 'AAA_USDT',
      settle: 'USDT',
      sub_user: 1,
      side: 'short',
      leverage: '0',
      cross_leverage_limit: '10',
      position_price: '1000',
      maintenance_margin_rate: '12.5',
      margin: '999',
      ...row,
    })),
  }))
}

test('aggregate each closing fee once using cross leverage and the correct closing direction', () => {
  const groups = positions({}, { close_fee: '1.5' }, { side: 'long', leverage: '5' })
  assert.equal(groups[0].totalMargin, 202.325)
  assert.equal(groups[1].totalMargin, 200.6)
  assert.equal(getMarginSummary(groups, account()).rate, undefined)
  assert.equal(positions({ cross_leverage_limit: '0' })[0].totalMargin, undefined)
})

test('use one shared cross-account ratio only when all positions agree', () => {
  const summary = getMarginSummary(positions({}, { market: 'BBB_USDT' }), account())
  assert.equal(summary.rate, 12.5)
  assert.equal(summary.totalMaintenanceMargin, 48)
  assert.equal(summary.estimatedMaintenance, true)
  for (const row of [{ sub_user: 2 }, { maintenance_margin_rate: '10' }, { maintenance_margin_rate: '0' }]) {
    const mixed = getMarginSummary(positions({}, row), account())
    assert.equal(mixed.rate, undefined)
    assert.equal(mixed.totalMaintenanceMargin, undefined)
  }
})

test('convert currency maintenance once and use margin balance, not equity or used margin', () => {
  const summary = getMarginSummary(positions({}, {}), account({
    total_margin_balance: '350',
    balances: {
      USDT: { total_maintenance_margin: '5' },
      BTC: { total_maintenance_margin: '0.001', index_price: '30000' },
    },
  }))
  assert.equal(summary.totalMaintenanceMargin, 35)
  assert.equal(summary.rate, 10)
  assert.equal(summary.estimatedMaintenance, false)
})

test('do not replace missing prices or a zero denominator with the shared ratio', () => {
  for (const amount of ['0', '1']) {
    const summary = getMarginSummary(positions({}), account({
      total_margin_balance: '150',
      balances: { BTC: { total_maintenance_margin: amount } },
    }))
    assert.equal(summary.totalMaintenanceMargin, amount === '0' ? 0 : undefined)
    assert.equal(summary.rate, undefined)
  }
})

test('CFD and futures use the same per-trade fees and account maintenance calculation', () => {
  const row = { base_symbol: 'GOLD', position_dir: 'sell', size: '0.5', leverage: '10', value: '1000', margin: '999', maintenance_margin_rate: '12.5' }
  const groups = parseTradfiPositionGroups(JSON.stringify({ data: { list: [row, { ...row, close_fee: '1.5' }] } }))
  const data = { total_equity: '600', total_follow_amount: '500', total_realized_pnl: '100', total_unrealized_pnl: '0', total_share_profit: '0' }
  const futures = positions({}, { close_fee: '1.5' })
  for (const extra of [{}, { total_margin_balance: '350', total_maintenance_margin: '35' }]) {
    const cfdAccount = parseTradfiAccountInfo(JSON.stringify({ data: { ...data, ...extra } }))
    assert.deepEqual(getMarginSummary(groups, cfdAccount), getMarginSummary(futures, account(extra)))
  }
})
