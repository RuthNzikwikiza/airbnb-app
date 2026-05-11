import { createContext, useContext, useReducer } from 'react'
import type { Dispatch } from 'react'
import { reducer } from './reducer'
import type { State, Action } from './types'

interface StoreContextType {
  state: State
  dispatch: Dispatch<Action>
}

const StoreContext = createContext<StoreContextType | null>(null)

const initialState: State = {
  listings: [],
  loading: true,
  filter: '',
  saved: [],
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      {children}
    </StoreContext.Provider>
  )
}

export function useStore(): StoreContextType {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}