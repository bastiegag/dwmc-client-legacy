import type { Meta, StoryObj } from '@storybook/react-vite'
import { http, HttpResponse } from 'msw'
import { expect } from 'storybook/test'

import { withAppProviders } from '../../../../.storybook/with-app-providers'
import { ResetPasswordForm } from './ResetPasswordForm'

const meta = {
    title: 'Design System/Product/Authentication/Reset Password Form',
    component: ResetPasswordForm,
    tags: ['autodocs'],
    decorators: [withAppProviders],
} satisfies Meta<typeof ResetPasswordForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ValidationErrors: Story = {
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Update password' }))
        await expect(
            canvas.findByText('Password must be at least 8 characters'),
        ).resolves.toBeVisible()
        await expect(canvas.findByText('Please confirm your password')).resolves.toBeVisible()
    },
}

export const WeakPasswordServerError: Story = {
    parameters: {
        msw: {
            handlers: [
                http.put('*/auth/v1/user*', () =>
                    HttpResponse.json(
                        {
                            error_code: 'weak_password',
                            msg: 'Password found in breach database',
                            weak_password: {
                                reasons: ['password_found_in_breach_database'],
                                message: 'Password found in breach database',
                            },
                        },
                        { status: 422 },
                    ),
                ),
            ],
        },
    },
    play: async ({ canvas, userEvent }) => {
        canvas.getByLabelText(/^New Password/).ownerDocument.defaultView?.localStorage.setItem(
            'sb-test-auth-token',
            JSON.stringify({
                access_token: 'storybook-access-token',
                refresh_token: 'storybook-refresh-token',
                expires_at: Math.floor(Date.now() / 1000) + 3600,
                user: { id: 'storybook-user', email: 'person@example.com' },
            }),
        )
        await userEvent.type(canvas.getByLabelText(/^New Password/), 'NewPassword123!')
        await userEvent.type(canvas.getByLabelText(/^Confirm New Password/), 'NewPassword123!')
        await userEvent.click(canvas.getByRole('button', { name: 'Update password' }))
        await expect(canvas.findByLabelText(/^New Password/)).resolves.toHaveAccessibleDescription(
            /this password does not meet the security requirements/i,
        )
    },
}
