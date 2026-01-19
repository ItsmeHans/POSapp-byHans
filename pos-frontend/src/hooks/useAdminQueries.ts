import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

export function useAdminProducts() {
  return useQuery({
    queryKey: ['admin-products'],
    queryFn: api.listAdminProducts,
  })
}

export function useAdminCategories() {
  return useQuery({
    queryKey: ['admin-categories'],
    queryFn: api.listCategories,
  })
}

export function useAdminUnits() {
  return useQuery({ queryKey: ['admin-units'], queryFn: api.listUnits })
}

export function useAdminOutlets() {
  return useQuery({ queryKey: ['admin-outlets'], queryFn: api.listOutlets })
}

export function useAdminWarehouses() {
  return useQuery({
    queryKey: ['admin-warehouses'],
    queryFn: api.listWarehouses,
  })
}

export function useAdminInventory() {
  return useQuery({
    queryKey: ['admin-inventory'],
    queryFn: api.listInventory,
  })
}
