import { Pencil, Plus } from 'lucide-react'

import { Button, Card } from '@/components/ui'

import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'

import { formatCurrency } from '@/lib/format-currency'

import { BudgetCategoryItem } from './BudgetCategoryItem'

type BudgetSectionCardProps = {
    section: BudgetSectionGroup
    onEdit: (budget: Budget) => void
    onAddCategory: (sectionId: string) => void
    onEditSection?: (sectionId: string) => void
}

export const BudgetSectionCard = ({
    section,
    onEdit,
    onAddCategory,
    onEditSection,
}: BudgetSectionCardProps) => {
    return (
        <Card className="min-w-0">
            <section aria-labelledby={`budget-section-${section.sectionId}`}>
                <header className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2
                            id={`budget-section-${section.sectionId}`}
                            className="break-words text-base font-semibold leading-6"
                        >
                            {onEditSection ? (
                                <button
                                    type="button"
                                    className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-md text-left transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                                    aria-label={`Edit ${section.sectionName} budget section`}
                                    onClick={() => onEditSection(section.sectionId)}
                                >
                                    <span className="break-words">{section.sectionName}</span>
                                    <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
                                </button>
                            ) : (
                                section.sectionName
                            )}
                        </h2>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {section.budgets.length}{' '}
                            {section.budgets.length === 1
                                ? 'budgeted category'
                                : 'budgeted categories'}
                        </p>
                    </div>
                    <div className="shrink-0 text-right">
                        <p className="text-xs text-muted-foreground">Total planned</p>
                        <p className="mt-1 break-all text-base font-semibold tabular-nums">
                            {formatCurrency(section.totalPlanned)}
                        </p>
                    </div>
                </header>

                {section.budgets.length > 0 ? (
                    <ul
                        aria-label={`${section.sectionName} budget categories`}
                        className="mt-3 divide-y divide-border/60"
                    >
                        {section.budgets.map((budget) => (
                            <BudgetCategoryItem key={budget.id} budget={budget} onEdit={onEdit} />
                        ))}
                    </ul>
                ) : (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                        No budgets in this section yet.
                    </p>
                )}

                <div className="mt-2 border-t border-border/60 pt-2">
                    <Button
                        type="button"
                        variant="link"
                        className="min-h-11 w-full justify-start"
                        aria-label={`Add category to ${section.sectionName} budget`}
                        onClick={() => onAddCategory(section.sectionId)}
                    >
                        <Plus aria-hidden="true" />
                        Add category
                    </Button>
                </div>
            </section>
        </Card>
    )
}
