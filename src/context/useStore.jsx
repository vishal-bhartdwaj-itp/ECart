import { useContext } from 'react'
import { StoreContext } from './storeContextObject'

export function useStore() {
  return useContext(StoreContext)
}
