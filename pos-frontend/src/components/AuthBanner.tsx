import { useEffect, useState } from 'react'

export function AuthBanner() {
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    setToken(localStorage.getItem('pos_token'))
  }, [])

  if (token) {
    return null
  }

  return (
    <div className="rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-600">
      Set <code className="font-semibold">pos_token</code> in localStorage to access
      admin endpoints.
    </div>
  )
}
