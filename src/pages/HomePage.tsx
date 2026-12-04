import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Box, Card, CardContent, CardActions, Typography, Button, IconButton, Avatar, CircularProgress, Alert, Fab, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, TextField, ListItemIcon } from '@mui/material'
import { ShoppingCart, Add, Edit, Delete, Group, People, ChevronRight, CheckCircle, ContentCopy, FilterList, ArrowUpward, ArrowDownward, MoreVert } from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'
import { useSupabase } from '../contexts/SupabaseContext'
import { getAllCategories, autoCategorize } from '../lib/categories'
import { v4 as uuidv4 } from 'uuid'

interface ListItem {
  id: string
  name: string
  quantity: number
  unit: string
  category: string
  checked: boolean
  order_index: number
  added_by: string
}

export default function HomePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { profile } = useAuth()
  const { getGroupLists, createList, deleteList, subscribeToGroupLists } = useSupabase()
  
  const [lists, setLists] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newListName, setNewListName] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(searchParams.get('group'))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (selectedGroupId) {
      loadLists()
      const unsubscribe = subscribeToGroupLists(selectedGroupId, () => loadLists())
      return () => unsubscribe()
    }
  }, [selectedGroupId])

  const loadLists = async () => {
    if (!selectedGroupId) return
    try {
      setLoading(true)
      const data = await getGroupLists(selectedGroupId)
      const listsWithCounts = await Promise.all(data.map(async (list) => {
        const { data: items } = await supabase.from('list_items').select('id, checked').eq('list_id', list.id)
        return {
          ...list,
          items_count: items?.length || 0,
          checked_count: items?.filter((i: any) => i.checked).length || 0
        }
      }))
      setLists(listsWithCounts)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateList = async () => {
    if (!newListName.trim() || !selectedGroupId) return
    setCreating(true)
    try {
      const { data, error } = await createList(selectedGroupId, newListName.trim())
      if (error) throw error
      if (data) {
        setNewListName('')
        navigate(`/list/${data.id}`)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteList = async (listId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm('Tem certeza que deseja excluir esta lista?')) return
    try {
      const { error } = await deleteList(listId)
      if (error) throw error
      setLists(prev => prev.filter(l => l.id !== listId))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleNavigateList = (listId: string) => {
    navigate(`/list/${listId}`)
  }

  if (!selectedGroupId) {
    return (
      <Box sx={{ maxWidth: 800, mx: 'auto' }}>
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography variant="h3" sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}>
            🛒 Lista de Compras
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Selecione um grupo na barra lateral ou crie um novo para começar
          </Typography>
          <Button variant="contained" size="large" startIcon={<Add />} onClick={() => navigate('/groups')}>
            Ir para Grupos
          </Button>
        </Box>
      </Box>
    )
  }

  const renderListCard = (list: any) => (
    <Card key={list.id} sx={{ flex: '1 1 280px', minWidth: 280, height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, flexGrow: 1, pr: 2 }}>
            {list.name}
          </Typography>
          <Tooltip title="Excluir lista">
            <IconButton size="small" onClick={(e) => handleDeleteList(list.id, e)}>
              <Delete />
            </IconButton>
          </Tooltip>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Typography variant="body2" color={list.checked_count === list.items_count && list.items_count > 0 ? 'success.main' : 'text.primary'}>
            {list.checked_count}/{list.items_count}
          </Typography>
          {list.items_count > 0 && list.checked_count < list.items_count && (
            <Typography variant="body2" color="warning.main">
              {list.items_count - list.checked_count} pendentes
            </Typography>
          )}
        </Box>

        <Typography variant="body2" color="text.secondary">
          Atualizada em {new Date(list.updated_at).toLocaleDateString('pt-BR', { 
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' 
          })}
        </Typography>
      </CardContent>
      <CardActions sx={{ px: 2, pb: 2, justifyContent: 'flex-end' }}>
        <Button size="small" onClick={(e) => { e.stopPropagation(); handleNavigateList(list.id) }}>
          Abrir
        </Button>
      </CardActions>
    </Card>
  )

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            Minhas Listas
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {lists.length} lista{lists.length !== 1 ? 's' : ''}
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setCreating(true)}
          disabled={creating}
        >
          Nova Lista
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}

      {creating && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <TextField
              fullWidth
              label="Nome da lista"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleCreateList()}
              slotProps={{
                input: {
                  startAdornment: <ListItemIcon><ShoppingCart /></ListItemIcon>
                }
              }}
            />
          </CardContent>
          <CardActions sx={{ justifyContent: 'flex-end' }}>
            <Button onClick={() => { setCreating(false); setNewListName('') }}>Cancelar</Button>
            <Button variant="contained" onClick={handleCreateList} disabled={creating || !newListName.trim()}>
              {creating ? <CircularProgress size={20} color="inherit" /> : 'Criar'}
            </Button>
          </CardActions>
        </Card>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : lists.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 6 }}>
          <CardContent>
            <ShoppingCart sx={{ fontSize: 64, color: 'text.disabled', mx: 'auto', mb: 2 }} />
            <Typography variant="h6" gutterBottom>Nenhuma lista ainda</Typography>
            <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Crie sua primeira lista de compras para começar
            </Typography>
            <Button variant="contained" startIcon={<Add />} onClick={() => setCreating(true)} sx={{ mt: 1 }}>
              Criar primeira lista
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          {lists.map(renderListCard)}
        </Box>
      )}

      <Fab
        variant="extended"
        color="primary"
        onClick={() => setCreating(true)}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1000 }}
        disabled={creating}
      >
        <Add /> Nova Lista
      </Fab>
    </Box>
  )
}

import { supabase } from '../lib/supabase'