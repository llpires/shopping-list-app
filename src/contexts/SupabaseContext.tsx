import { createContext, useContext, ReactNode, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Database } from '../lib/types/database'

type Tables = Database['public']['Tables']

interface SupabaseContextType {
  getUserGroups: () => Promise<Tables['groups']['Row'][]>
  createGroup: (name: string, description?: string) => Promise<{ data: Tables['groups']['Row'] | null; error: Error | null }>
  updateGroup: (groupId: string, data: Partial<Tables['groups']['Update']>) => Promise<{ error: Error | null }>
  deleteGroup: (groupId: string) => Promise<{ error: Error | null }>
  getGroupMembers: (groupId: string) => Promise<(Tables['group_members']['Row'] & { profiles: Tables['profiles']['Row'] })[]>
  updateMemberRole: (groupId: string, userId: string, role: 'admin' | 'member') => Promise<{ error: Error | null }>
  removeMember: (groupId: string, userId: string) => Promise<{ error: Error | null }>
  leaveGroup: (groupId: string) => Promise<{ error: Error | null }>
  createInvite: (groupId: string, email: string) => Promise<{ data: Tables['group_invites']['Row'] | null; error: Error | null }>
  getGroupInvites: (groupId: string) => Promise<Tables['group_invites']['Row'][]>
  cancelInvite: (inviteId: string) => Promise<{ error: Error | null }>
  acceptInvite: (token: string) => Promise<{ error: Error | null }>
  getGroupLists: (groupId: string) => Promise<Tables['shopping_lists']['Row'][]>
  createList: (groupId: string, name: string) => Promise<{ data: Tables['shopping_lists']['Row'] | null; error: Error | null }>
  updateList: (listId: string, data: Partial<Tables['shopping_lists']['Update']>) => Promise<{ error: Error | null }>
  deleteList: (listId: string) => Promise<{ error: Error | null }>
  getListItems: (listId: string) => Promise<Tables['list_items']['Row'][]>
  addItem: (listId: string, item: Tables['list_items']['Insert']) => Promise<{ data: Tables['list_items']['Row'] | null; error: Error | null }>
  updateItem: (itemId: string, data: Partial<Tables['list_items']['Update']>) => Promise<{ error: Error | null }>
  deleteItem: (itemId: string) => Promise<{ error: Error | null }>
  reorderItems: (items: { id: string; order_index: number }[]) => Promise<{ error: Error | null }>
  bulkAddItems: (listId: string, items: Tables['list_items']['Insert'][]) => Promise<{ error: Error | null }>
  toggleItemChecked: (itemId: string, checked: boolean) => Promise<{ error: Error | null }>
  clearCheckedItems: (listId: string) => Promise<{ error: Error | null }>
  subscribeToList: (listId: string, callback: (payload: any) => void) => () => void
  subscribeToGroupLists: (groupId: string, callback: (payload: any) => void) => () => void
}

const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined)

export function SupabaseProvider({ children }: { children: ReactNode }) {
  const getUserGroups = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []
    const { data, error } = await supabase.rpc('get_user_groups', { user_id: user.id })
    if (error) throw error
    return data as Tables['groups']['Row'][]
  }, [])

  const createGroup = useCallback(async (name: string, description?: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { data: null, error: new Error('Not authenticated') }
    const { data, error } = await supabase
      .from('groups')
      .insert({ name, description, created_by: user.id })
      .select()
      .single()
    if (!error && data) {
      await supabase.from('group_members').insert({ group_id: data.id, user_id: user.id, role: 'admin' })
    }
    return { data: data as Tables['groups']['Row'] | null, error: error as Error | null }
  }, [])

  const updateGroup = useCallback(async (groupId: string, updates: Partial<Tables['groups']['Update']>) => {
    const { error } = await supabase.from('groups').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', groupId)
    return { error: error as Error | null }
  }, [])

  const deleteGroup = useCallback(async (groupId: string) => {
    const { error } = await supabase.from('groups').delete().eq('id', groupId)
    return { error: error as Error | null }
  }, [])

  const getGroupMembers = useCallback(async (groupId: string) => {
    const { data, error } = await supabase
      .from('group_members')
      .select('*, profiles(*)')
      .eq('group_id', groupId)
    if (error) throw error
    return data as (Tables['group_members']['Row'] & { profiles: Tables['profiles']['Row'] })[]
  }, [])

  const updateMemberRole = useCallback(async (groupId: string, userId: string, role: 'admin' | 'member') => {
    const { error } = await supabase.from('group_members').update({ role }).eq('group_id', groupId).eq('user_id', userId)
    return { error: error as Error | null }
  }, [])

  const removeMember = useCallback(async (groupId: string, userId: string) => {
    const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId)
    return { error: error as Error | null }
  }, [])

  const leaveGroup = useCallback(async (groupId: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: new Error('Not authenticated') }
    return removeMember(groupId, user.id)
  }, [])

  const createInvite = useCallback(async (groupId: string, email: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { data: null, error: new Error('Not authenticated') }
    const token = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    const { data, error } = await supabase
      .from('group_invites')
      .insert({ group_id: groupId, email, invited_by: user.id, token, expires_at: expiresAt })
      .select()
      .single()
    return { data: data as Tables['group_invites']['Row'] | null, error: error as Error | null }
  }, [])

  const getGroupInvites = useCallback(async (groupId: string) => {
    const { data, error } = await supabase
      .from('group_invites')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as Tables['group_invites']['Row'][]
  }, [])

  const cancelInvite = useCallback(async (inviteId: string) => {
    const { error } = await supabase.from('group_invites').delete().eq('id', inviteId)
    return { error: error as Error | null }
  }, [])

  const acceptInvite = useCallback(async (token: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: new Error('Not authenticated') }
    const { error } = await supabase.rpc('accept_group_invite', { invite_token: token, user_id: user.id })
    return { error: error as Error | null }
  }, [])

  const getGroupLists = useCallback(async (groupId: string) => {
    const { data, error } = await supabase
      .from('shopping_lists')
      .select('*')
      .eq('group_id', groupId)
      .order('updated_at', { ascending: false })
    if (error) throw error
    return data as Tables['shopping_lists']['Row'][]
  }, [])

  const createList = useCallback(async (groupId: string, name: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { data: null, error: new Error('Not authenticated') }
    const { data, error } = await supabase
      .from('shopping_lists')
      .insert({ name, group_id: groupId, created_by: user.id })
      .select()
      .single()
    return { data: data as Tables['shopping_lists']['Row'] | null, error: error as Error | null }
  }, [])

  const updateList = useCallback(async (listId: string, updates: Partial<Tables['shopping_lists']['Update']>) => {
    const { error } = await supabase.from('shopping_lists').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', listId)
    return { error: error as Error | null }
  }, [])

  const deleteList = useCallback(async (listId: string) => {
    const { error } = await supabase.from('shopping_lists').delete().eq('id', listId)
    return { error: error as Error | null }
  }, [])

  const getListItems = useCallback(async (listId: string) => {
    const { data, error } = await supabase
      .from('list_items')
      .select('*')
      .eq('list_id', listId)
      .order('order_index', { ascending: true })
    if (error) throw error
    return data as Tables['list_items']['Row'][]
  }, [])

  const addItem = useCallback(async (listId: string, item: Tables['list_items']['Insert']) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { data: null, error: new Error('Not authenticated') }
    const { data, error } = await supabase
      .from('list_items')
      .insert({ ...item, list_id: listId, added_by: user.id })
      .select()
      .single()
    return { data: data as Tables['list_items']['Row'] | null, error: error as Error | null }
  }, [])

  const updateItem = useCallback(async (itemId: string, updates: Partial<Tables['list_items']['Update']>) => {
    const { error } = await supabase.from('list_items').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', itemId)
    return { error: error as Error | null }
  }, [])

  const deleteItem = useCallback(async (itemId: string) => {
    const { error } = await supabase.from('list_items').delete().eq('id', itemId)
    return { error: error as Error | null }
  }, [])

  const reorderItems = useCallback(async (items: { id: string; order_index: number }[]) => {
    const updates = items.map(({ id, order_index }) => 
      supabase.from('list_items').update({ order_index, updated_at: new Date().toISOString() }).eq('id', id)
    )
    const results = await Promise.all(updates)
    const error = results.find(r => r.error)?.error
    return { error: error as Error | null }
  }, [])

  const bulkAddItems = useCallback(async (listId: string, items: Tables['list_items']['Insert'][]) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: new Error('Not authenticated') }
    const itemsWithMeta = items.map((item, index) => ({
      ...item,
      list_id: listId,
      added_by: user.id,
      order_index: index
    }))
    const { error } = await supabase.from('list_items').insert(itemsWithMeta)
    return { error: error as Error | null }
  }, [])

  const toggleItemChecked = useCallback(async (itemId: string, checked: boolean) => {
    const { error } = await supabase.from('list_items').update({ checked, updated_at: new Date().toISOString() }).eq('id', itemId)
    return { error: error as Error | null }
  }, [])

  const clearCheckedItems = useCallback(async (listId: string) => {
    const { error } = await supabase.from('list_items').delete().eq('list_id', listId).eq('checked', true)
    return { error: error as Error | null }
  }, [])

  const subscribeToList = useCallback((listId: string, callback: (payload: any) => void) => {
    const channel = supabase
      .channel(`list:${listId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'list_items', filter: `list_id=eq.${listId}` }, callback)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  const subscribeToGroupLists = useCallback((groupId: string, callback: (payload: any) => void) => {
    const channel = supabase
      .channel(`group_lists:${groupId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_lists', filter: `group_id=eq.${groupId}` }, callback)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  const value: SupabaseContextType = {
    getUserGroups,
    createGroup,
    updateGroup,
    deleteGroup,
    getGroupMembers,
    updateMemberRole,
    removeMember,
    leaveGroup,
    createInvite,
    getGroupInvites,
    cancelInvite,
    acceptInvite,
    getGroupLists,
    createList,
    updateList,
    deleteList,
    getListItems,
    addItem,
    updateItem,
    deleteItem,
    reorderItems,
    bulkAddItems,
    toggleItemChecked,
    clearCheckedItems,
    subscribeToList,
    subscribeToGroupLists
  }

  return <SupabaseContext.Provider value={value}>{children}</SupabaseContext.Provider>
}

export function useSupabase() {
  const context = useContext(SupabaseContext)
  if (!context) throw new Error('useSupabase must be used within SupabaseProvider')
  return context
}