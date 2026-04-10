/**
 * Login Form Component
 * 
 * Client component for user login with email and password.
 */

'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { loginSchema } from '@/lib/validations/auth'

type LoginFormValues = z.infer<typeof loginSchema>

// Re-export type for convenience
export type { LoginFormValues }

interface LoginFormProps {
    login: (formData: FormData) => Promise<void>
}

export function LoginForm({ login }: LoginFormProps) {
    const [isLoading, setIsLoading] = useState(false)
    const searchParams = useSearchParams()
    const error = searchParams.get('error')
    const message = searchParams.get('message')

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    })

    async function onSubmit(values: LoginFormValues) {
        setIsLoading(true)
        try {
            const formData = new FormData()
            formData.append('email', values.email)
            formData.append('password', values.password)
            await login(formData)
            // Login succeeded - redirect() in server action will throw NEXT_REDIRECT
            // This code won't execute normally, but if it does, force a full page reload
        } catch (error) {
            // NEXT_REDIRECT error is expected - it means redirect happened
            // Force full page reload to ensure cookies are available in browser
            if (error && typeof error === 'object' && 'digest' in error &&
                typeof error.digest === 'string' && error.digest.includes('NEXT_REDIRECT')) {
                // El digest tiene formato: "NEXT_REDIRECT;push;/path;..."
                const parts = (error.digest as string).split(';')
                const destination = parts.find((p) => p.startsWith('/')) ?? '/'
                window.location.href = destination
                return // Don't set loading to false as page will reload
            }
            // Only handle non-redirect errors
            setIsLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            {error && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {error}
                </div>
            )}
            {message && (
                <div className="rounded-md bg-green-500/10 p-3 text-sm text-green-600 dark:text-green-400">
                    {message}
                </div>
            )}
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                    <Input
                                        type="email"
                                        placeholder="you@example.com"
                                        autoComplete="email"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                            <FormItem>
                                <div className="flex items-center justify-between">
                                    <FormLabel>Contraseña</FormLabel>
                                    <Link
                                        href="/forgot-password"
                                        className="text-sm text-muted-foreground hover:text-primary transition-colors"
                                    >
                                        ¿Olvidaste tu contraseña?
                                    </Link>
                                </div>
                                <FormControl>
                                    <Input
                                        type="password"
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? 'Iniciando sesión...' : 'Iniciar sesión'}
                    </Button>
                </form>
            </Form>
            <div className="text-center text-sm text-muted-foreground">
                ¿No tenés cuenta?{' '}
                <Link href="/signup" className="text-primary hover:underline">
                    Registrate
                </Link>
            </div>
        </div>
    )
}
