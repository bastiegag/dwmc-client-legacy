import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'
import { createBudget, createBudgetSection } from '@/test/fixtures/domain'
import { render, screen, within } from '@/test/utils/render'

import { BudgetRemainingSectionCard } from './BudgetRemainingSectionCard'

describe('BudgetRemainingSectionCard', () => {
    it('shows inline remaining text, over-budget counts, and selects category indicators', async () => {
        const user = userEvent.setup()
        const budgets = [
            createBudget({
                id: 'budget-groceries',
                amount: 100,
                spent: 125,
                remaining: -25,
                progress: 125,
                isOverBudget: true,
            }),
            createBudget({
                id: 'budget-dining',
                amount: 80,
                spent: 20,
                remaining: 60,
                progress: 25,
                isOverBudget: false,
                category: {
                    ...createBudget().category,
                    id: 'category-dining',
                    name: 'Dining',
                },
            }),
        ]
        const section = groupBudgetsBySection(budgets)[0]
        const onSelectBudget = vi.fn()
        render(<BudgetRemainingSectionCard section={section} onSelectBudget={onSelectBudget} />)

        const card = screen.getByRole('region', { name: 'Household' })
        expect(card.querySelector('header span.rounded-full')).not.toBeInTheDocument()
        expect(within(card).getByText(/remaining$/)).toHaveTextContent(
            `${formatCurrency(35).replace(/\u00a0/g, ' ')} remaining`,
        )
        expect(within(card).getByText('1 category over budget')).toBeInTheDocument()

        await user.click(within(card).getByRole('button', { name: /Groceries/ }))
        expect(onSelectBudget).toHaveBeenCalledWith(budgets[0])
    })

    it('renders empty sections without budget management actions', () => {
        const emptySection = groupBudgetsBySection(
            [],
            [createBudgetSection({ id: 'section-empty', name: 'Household' })],
        )[0]
        render(<BudgetRemainingSectionCard section={emptySection} onSelectBudget={vi.fn()} />)

        expect(screen.getByText('No budgets in this section yet.')).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: /Add category/ })).not.toBeInTheDocument()
    })
})
