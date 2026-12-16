import type { Meta, StoryObj } from '@storybook/react-vite'

import { createTransactionOverview } from '@/test/fixtures/domain'

import { TransactionCashFlowChart } from './TransactionCashFlowChart'

const mixedSeries = createTransactionOverview().dailyCashFlow
const zeroSeries = mixedSeries.map((day) => ({
    ...day,
    incomeTotal: 0,
    expenseTotal: 0,
    transferTotal: 0,
    netTotal: 0,
}))

const meta = {
    title: 'Features/Transactions/Overview/Daily Cash Flow',
    component: TransactionCashFlowChart,
} satisfies Meta<typeof TransactionCashFlowChart>

export default meta
type Story = StoryObj<typeof meta>

export const MixedActivity: Story = {
    args: { dailyCashFlow: mixedSeries },
}

export const NoCashFlowActivity: Story = {
    args: { dailyCashFlow: zeroSeries },
}
