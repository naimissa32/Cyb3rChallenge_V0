/**
 * Forgot Password Form Component
 * 
 * Client component for requesting password reset.
 */

'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { requestPasswordReset } from '@/app/forgot-password/actions'

const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'El email es requerido').email('Ingresá un email válido'),
})

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>

export function ForgotPasswordForm() {
  const [isLoading, setIsLoading] = useState(false)
  const searchParams = useSearchParams()
  const router = useRouter()
  const error = searchParams.get('error')
  const message = searchParams.get('message')

  // Reset loading state when message or error appears (after redirect)
  useEffect(() => {
    if (message || error) {
      setIsLoading(false)
    }
  }, [message, error])

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  async function onSubmit(values: ForgotPasswordFormValues) {
    setIsLoading(true)
    try {
      const formData = new FormData()
      formData.append('email', values.email)
      await requestPasswordReset(formData)
      // Server action will redirect, so this won't execute normally
      // If we get here, something went wrong - reset loading and refresh
      setTimeout(() => {
        setIsLoading(false)
        router.refresh()
      }, 1000)
    } catch (error) {
      // NEXT_REDIRECT error is expected - it means redirect happened
      if (error && typeof error === 'object' && 'digest' in error &&
          typeof error.digest === 'string' && error.digest.includes('NEXT_REDIRECT')) {
        // Redirect happened - refresh the page to show the message
        router.refresh()
        return // Don't set loading to false as page will refresh
      }
      // Other errors - reset loading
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
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? 'Enviando...' : 'Enviar link de recuperación'}
          </Button>
        </form>
      </Form>
      <div className="text-center text-sm text-muted-foreground space-y-2">
        <div>
          ¿Recordaste tu contraseña?{' '}
          <Link href="/login" className="text-primary hover:underline">
            Iniciá sesión
          </Link>
        </div>
        <div>
          ¿No tenés cuenta?{' '}
          <Link href="/signup" className="text-primary hover:underline">
            Registrate
          </Link>
        </div>
      </div>
    </div>
  )
}
