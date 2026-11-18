'use client'

import { useContext } from 'react'

import { AdvertisingGoPlusContext } from '../contexts/advertising-provider'

/** The app zone's paid-plan entry handler, or `null` where entries are plain links. */
export function useGoPlus() {
  return useContext(AdvertisingGoPlusContext)
}
