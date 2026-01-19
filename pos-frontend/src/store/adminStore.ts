import { create } from 'zustand'

type AdminStore = {
  activeTab: 'products' | 'categories' | 'units' | 'outlets' | 'warehouses'
  setActiveTab: (tab: AdminStore['activeTab']) => void
}

export const useAdminStore = create<AdminStore>()((set) => ({
  activeTab: 'products',
  setActiveTab: (tab) => set({ activeTab: tab }),
}))
