/** Accesses the shared «My consoles» selection and its sheet. */
'use client'

import { use } from 'react'

import { MyConsolesContext } from '@/contexts/my-consoles-provider'

export function useMyConsoles() {
  const context = use(MyConsolesContext)
  if (!context) {
    throw new Error('useMyConsoles must be used within a <MyConsolesProvider>')
  }
  return context
}
