import { useContext } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import {
    AppBottomNavigation,
    AppTopBar,
    ContextualFloatingActionButton,
    DesktopSidebar,
    SectionNavigation,
    SkipLink,
} from '@/components/layout'

import { useLogout } from '@/features/auth'
import { getTransactionNavigationSearch } from '@/features/transactions/navigation'

import { cn } from '@/lib/utils'
import { MonthNavigator, useSelectedMonth } from '@/shared/month'
import { PrimaryActionContext, PrimaryActionProvider } from '@/shared/primary-action'

const monthNavRoutes = ['/budgets']

const AppMain = () => {
    const primaryAction = useContext(PrimaryActionContext)
    const hasContextualAction = Boolean(
        primaryAction?.action && primaryAction.action.isVisible !== false,
    )

    return (
        <main
            id="main-content"
            tabIndex={-1}
            className={cn(
                'flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 lg:pb-8',
                hasContextualAction
                    ? 'pb-[calc(11rem+env(safe-area-inset-bottom))]'
                    : 'pb-[calc(6rem+1.5rem+env(safe-area-inset-bottom))]',
            )}
        >
            <Outlet />
        </main>
    )
}

const getSectionNavigation = (pathname: string, search: string) => {
    if (pathname === '/transactions' || pathname === '/transactions/list') {
        const transactionSearch = getTransactionNavigationSearch(search)
        return {
            ariaLabel: 'Transactions views',
            items: [
                {
                    name: 'Overview',
                    to: { pathname: '/transactions', search: transactionSearch },
                },
                {
                    name: 'History',
                    to: { pathname: '/transactions/list', search: transactionSearch },
                },
            ],
        }
    }

    if (pathname === '/budgets' || pathname === '/budgets/remaining') {
        return {
            ariaLabel: 'Budget views',
            items: [
                { name: 'Plan', to: { pathname: '/budgets', search } },
                { name: 'Remaining', to: { pathname: '/budgets/remaining', search } },
            ],
        }
    }

    return null
}

export const AppLayout = () => {
    const { logout, isPending: isLoggingOut } = useLogout()
    const { pathname, search } = useLocation()
    const { label, goToPreviousMonth, goToNextMonth } = useSelectedMonth()

    const sectionNavigation = getSectionNavigation(pathname, search)
    const showMonthNav = monthNavRoutes.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
    return (
        <>
            <SkipLink />
            <DesktopSidebar />

            <PrimaryActionProvider>
                <div className="flex min-h-dvh flex-col lg:pl-64">
                    <AppTopBar onLogout={logout} isLoggingOut={isLoggingOut} />

                    {sectionNavigation ? (
                        <SectionNavigation
                            ariaLabel={sectionNavigation.ariaLabel}
                            items={sectionNavigation.items}
                        />
                    ) : null}

                    {showMonthNav && (
                        <div className="flex items-center justify-center px-4 py-4 lg:px-8">
                            <MonthNavigator
                                label={label}
                                onPreviousMonth={goToPreviousMonth}
                                onNextMonth={goToNextMonth}
                            />
                        </div>
                    )}

                    <AppMain />
                </div>

                <AppBottomNavigation />
                <ContextualFloatingActionButton />
            </PrimaryActionProvider>
        </>
    )
}
