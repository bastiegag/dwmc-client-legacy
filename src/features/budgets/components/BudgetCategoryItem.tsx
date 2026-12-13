import { ChevronRight, Tag } from 'lucide-react'

import type { Budget } from '@/features/budgets/types/budget.types'

import { formatCurrency } from '@/lib/format-currency'
import { getFinanceIconOption } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

type BudgetCategoryItemProps = {
    budget: Budget
    onEdit: (budget: Budget) => void
}

export const BudgetCategoryItem = ({ budget, onEdit }: BudgetCategoryItemProps) => {
    const { category } = budget
    const Icon = getFinanceIconOption(category.icon)?.Component ?? Tag
    const sectionColor = isSemanticColor(category.section.color)
        ? category.section.color
        : undefined
    return (
        <li className="min-w-0 py-1">
            <button
                type="button"
                className="flex min-h-12 w-full min-w-0 items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/70 active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                onClick={() => onEdit(budget)}
            >
                <span
                    className={`grid size-9 shrink-0 place-items-center rounded-full ${sectionColor ? getSemanticColorClassName(sectionColor) : 'bg-muted text-foreground'}`}
                    style={
                        sectionColor ? { color: `var(--${sectionColor}-foreground)` } : undefined
                    }
                    aria-hidden="true"
                >
                    <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium">{category.name}</span>
                </span>
                <span className="min-w-0 max-w-[42%] shrink-0 text-right">
                    <span className="block break-all text-sm font-semibold leading-snug tabular-nums">
                        {formatCurrency(budget.amount)}
                    </span>
                </span>
                <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            </button>
        </li>
    )
}
