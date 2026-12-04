import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  Box, Card, CardContent, Typography, Button, IconButton, TextField, 
  Chip, CircularProgress, Alert, Fab, Tooltip, Dialog, DialogTitle, DialogContent, 
  DialogActions, FormControl, InputLabel, Select, MenuItem, ListItemIcon, ListItemText,
  Accordion, AccordionSummary, AccordionDetails,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Menu, MenuItem as MenuItemComp, Checkbox, Divider
} from '@mui/material'
import { 
  Add, Edit, Delete, CheckCircle, ContentCopy, FilterList, ArrowUpward, ArrowDownward, 
  MoreVert, ContentPaste, UploadFile, Share, Close, Check, ShoppingCart,
  Category as CategoryIcon, ExpandMore
} from '@mui/icons-material'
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

export default function ListPage() {
  const { listId } = useParams<{ listId: string }>()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { 
    getListItems, addItem, updateItem, deleteItem, reorderItems, 
    bulkAddItems, toggleItemChecked, clearCheckedItems, subscribeToList,
    updateList
  } = useSupabase()
  
  const [listName, setListName] = useState('')
  const [items, setItems] = useState<ListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importPreview, setImportPreview] = useState<ListItem[]>([])
  const [importProcessing, setImportProcessing] = useState(false)
  
  const [addItemOpen, setAddItemOpen] = useState(false)
  const [newItemName, setNewItemName] = useState('')
  const [newItemQuantity, setNewItemQuantity] = useState(1)
  const [newItemUnit, setNewItemUnit] = useState('')
  const [newItemCategory, setNewItemCategory] = useState('')
  const [addingItem, setAddingItem] = useState(false)
  
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editQuantity, setEditQuantity] = useState(1)
  const [editUnit, setEditUnit] = useState('')
  const [editCategory, setEditCategory] = useState('')
  
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuItemId, setMenuItemId] = useState<string | null>(null)
  
  const categories = getAllCategories()
  const categoryNames = categories.map(c => c.name)
  const commonUnits = ['un', 'kg', 'g', 'L', 'ml', 'pcs', 'cx', 'pct', 'saco', 'lata', 'garrafa', 'caixa']

  useEffect(() => {
    if (!listId) return
    loadList()
    const unsubscribe = subscribeToList(listId, () => loadList())
    return () => unsubscribe()
  }, [listId])

  const loadList = async () => {
    if (!listId) return
    try {
      setLoading(true)
      const [listData, itemsData] = await Promise.all([
        supabase.from('shopping_lists').select('name').eq('id', listId).single(),
        getListItems(listId)
      ])
      if (listData.data) setListName(listData.data.name)
      const formattedItems = itemsData.map(item => ({
        ...item,
        unit: item.unit || ''
      })) as ListItem[]
      setItems(formattedItems)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveListName = async () => {
    if (!listId || !listName.trim()) return
    try {
      const { error } = await updateList(listId, { name: listName.trim() })
      if (error) throw error
      showSuccess('Lista renomeada')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleAddItem = async () => {
    if (!newItemName.trim() || !listId) return
    setAddingItem(true)
    try {
      const category = newItemCategory || autoCategorize(newItemName).name
      const { error } = await addItem(listId, {
        name: newItemName.trim(),
        quantity: newItemQuantity,
        unit: newItemUnit || null,
        category,
        checked: false,
        order_index: items.length,
        added_by: profile?.id || '',
        list_id: listId
      })
      if (error) throw error
      setNewItemName('')
      setNewItemQuantity(1)
      setNewItemUnit('')
      setNewItemCategory('')
      setAddItemOpen(false)
      showSuccess('Item adicionado')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setAddingItem(false)
    }
  }

  const handleUpdateItem = async (itemId: string, updates: Partial<ListItem>) => {
    try {
      const { error } = await updateItem(itemId, updates)
      if (error) throw error
      setItems(prev => prev.map(item => item.id === itemId ? { ...item, ...updates } : item))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleToggleChecked = async (itemId: string, checked: boolean) => {
    await handleUpdateItem(itemId, { checked })
  }

  const handleDeleteItem = async (itemId: string) => {
    try {
      const { error } = await deleteItem(itemId)
      if (error) throw error
      setItems(prev => prev.filter(item => item.id !== itemId))
      showSuccess('Item removido')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    const newItems = [...items]
    const [removed] = newItems.splice(fromIndex, 1)
    newItems.splice(toIndex, 0, removed)
    const updates = newItems.map((item, index) => ({ id: item.id, order_index: index }))
    try {
      const { error } = await reorderItems(updates)
      if (error) throw error
      setItems(newItems)
    } catch (err: any) {
      setError(err.message)
      loadList()
    }
  }

  const handleClearChecked = async () => {
    if (!listId) return
    try {
      const { error } = await clearCheckedItems(listId)
      if (error) throw error
      setItems(prev => prev.filter(item => !item.checked))
      showSuccess('Itens marcados removidos')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const parseImportText = (text: string): ListItem[] => {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0)
    return lines.map((line, index) => {
      const parts = line.split(' ')
      let quantity = 1
      let unit = ''
      let name = line
      
      const firstNum = parseFloat(parts[0].replace(',', '.'))
      if (!isNaN(firstNum) && parts.length > 1) {
        quantity = firstNum
        if (commonUnits.includes(parts[1].toLowerCase())) {
          unit = parts[1]
          name = parts.slice(2).join(' ')
        } else {
          name = parts.slice(1).join(' ')
        }
      }
      
      const category = autoCategorize(name).name
      return {
        id: uuidv4(),
        name,
        quantity,
        unit,
        category,
        checked: false,
        order_index: items.length + index,
        added_by: profile?.id || ''
      }
    })
  }

  const handleImportTextChange = (text: string) => {
    setImportText(text)
    setImportPreview(parseImportText(text))
  }

  const handleImportFile = (file: File) => {
    setImportFile(file)
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      setImportText(text)
      setImportPreview(parseImportText(text))
    }
    reader.readAsText(file)
  }

  const handleConfirmImport = async () => {
    if (!listId || importPreview.length === 0) return
    setImportProcessing(true)
    try {
      const itemsToAdd = importPreview.map(item => ({
        name: item.name,
        quantity: item.quantity,
        unit: item.unit || null,
        category: item.category,
        checked: false,
        order_index: item.order_index,
        added_by: profile?.id || '',
        list_id: listId
      }))
      const { error } = await bulkAddItems(listId, itemsToAdd)
      if (error) throw error
      setImportOpen(false)
      setImportText('')
      setImportPreview([])
      setImportFile(null)
      showSuccess(`${itemsToAdd.length} itens importados`)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setImportProcessing(false)
    }
  }

  const handleEditStart = (item: ListItem) => {
    setEditingItemId(item.id)
    setEditName(item.name)
    setEditQuantity(item.quantity)
    setEditUnit(item.unit)
    setEditCategory(item.category)
  }

  const handleEditSave = async () => {
    if (!editingItemId || !editName.trim()) return
    await handleUpdateItem(editingItemId, {
      name: editName.trim(),
      quantity: editQuantity,
      unit: editUnit || null,
      category: editCategory || autoCategorize(editName).name
    })
    setEditingItemId(null)
    showSuccess('Item atualizado')
  }

  const handleEditCancel = () => {
    setEditingItemId(null)
  }

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, itemId: string) => {
    setMenuAnchor(event.currentTarget)
    setMenuItemId(itemId)
  }

  const handleMenuClose = () => {
    setMenuAnchor(null)
    setMenuItemId(null)
  }

  const showSuccess = (msg: string) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(null), 3000)
  }

  const groupedItems = items.reduce((acc, item) => {
    const cat = item.category || 'Outros'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(item)
    return acc
  }, {} as Record<string, ListItem[]>)

  const sortedCategories = Object.keys(groupedItems).sort((a, b) => {
    const idxA = categories.findIndex(c => c.name === a)
    const idxB = categories.findIndex(c => c.name === b)
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB)
  })

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, minWidth: 200 }}>
          <IconButton onClick={() => navigate(-1)} aria-label="Voltar">
            <ArrowUpward />
          </IconButton>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 600, mb: 0.5 }}>
              {listName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {items.filter(i => !i.checked).length} de {items.length} itens pendentes
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Importar itens">
            <IconButton onClick={() => setImportOpen(true)}><ContentPaste /></IconButton>
          </Tooltip>
          <Tooltip title="Limpar marcados">
            <IconButton onClick={handleClearChecked} disabled={!items.some(i => i.checked)}>
              <Delete />
            </IconButton>
          </Tooltip>
          <Tooltip title="Compartilhar lista">
            <IconButton><Share /></IconButton>
          </Tooltip>
          <IconButton onClick={() => setMenuAnchor(event.currentTarget as HTMLElement)}>
            <MoreVert />
          </IconButton>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(null)}>{success}</Alert>}

      <Fab
        variant="extended"
        color="primary"
        onClick={() => setAddItemOpen(true)}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1000 }}
      >
        <Add /> Adicionar Item
      </Fab>

      {items.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 6 }}>
          <CardContent>
            <ShoppingCart sx={{ fontSize: 64, color: 'text.disabled', mx: 'auto', mb: 2 }} />
            <Typography variant="h6" gutterBottom>Lista vazia</Typography>
            <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Adicione itens ou importe uma lista
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 2 }}>
              <Button variant="contained" startIcon={<Add />} onClick={() => setAddItemOpen(true)}>
                Adicionar Item
              </Button>
              <Button variant="outlined" startIcon={<ContentPaste />} onClick={() => setImportOpen(true)}>
                Importar
              </Button>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <Box>
          {sortedCategories.map((categoryName) => {
            const catItems = groupedItems[categoryName]
            const catInfo = categories.find(c => c.name === categoryName) || { icon: '📦', color: '#9e9e9e' }
            const checkedCount = catItems.filter(i => i.checked).length
            
            return (
              <Accordion key={categoryName} defaultExpanded={checkedCount < catItems.length} sx={{ mb: 2 }}>
                <AccordionSummary
                  expandIcon={<ExpandMore />}
                  sx={{ background: catInfo.color + '15', borderRadius: 2 }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
                    <Chip
                      icon={<CategoryIcon fontSize="small" />}
                      label={categoryName}
                      color="default"
                      variant="outlined"
                      size="small"
                      sx={{ backgroundColor: catInfo.color + '20', borderColor: catInfo.color }}
                    />
                    <Typography variant="body1" sx={{ fontWeight: 500, flexGrow: 1 }}>
                      {catItems.length} item{catItems.length !== 1 ? 's' : ''}
                    </Typography>
                    {checkedCount > 0 && (
                      <Chip
                        label={`${checkedCount} comprado${checkedCount !== 1 ? 's' : ''}`}
                        color="success"
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <TableContainer>
                    <Table size="small">
                      <TableBody>
                        {catItems.map((item) => (
                          <TableRow
                            key={item.id}
                            sx={{ 
                              opacity: item.checked ? 0.6 : 1,
                              '&:last-child td': { borderBottom: 'none' }
                            }}
                          >
                            <TableCell size="small" width={48} sx={{ py: 1 }}>
                              <Checkbox
                                checked={item.checked}
                                onChange={(e) => handleToggleChecked(item.id, e.target.checked)}
                                size="small"
                                color="primary"
                              />
                            </TableCell>
                            <TableCell size="small" sx={{ py: 1 }}>
                              {editingItemId === item.id ? (
                                <TextField
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  onKeyDown={(e) => { if (e.key === 'Enter') handleEditSave() }}
                                  autoFocus
                                  size="small"
                                  sx={{ width: '100%' }}
                                />
                              ) : (
                                <Typography 
                                  variant="body1" 
                                  sx={{ 
                                    textDecoration: item.checked ? 'line-through' : 'none',
                                    color: item.checked ? 'text.disabled' : 'text.primary',
                                    cursor: 'pointer'
                                  }}
                                  onClick={() => handleEditStart(item)}
                                >
                                  {item.name}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell size="small" width={120} sx={{ py: 1 }}>
                              {editingItemId === item.id ? (
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                  <TextField
                                    value={editQuantity}
                                    onChange={(e) => setEditQuantity(parseFloat(e.target.value) || 1)}
                                    type="number"
                                    size="small"
                                    sx={{ width: 70 }}
                                  />
                                  <FormControl size="small" sx={{ ml: 0.5, minWidth: 80 }}>
                                    <Select
                                      value={editUnit}
                                      onChange={(e) => setEditUnit(e.target.value)}
                                      displayEmpty
                                      native
                                    >
                                      <option value="" />
                                      {commonUnits.map(u => <option key={u} value={u}>{u}</option>)}
                                    </Select>
                                  </FormControl>
                                </Box>
                              ) : (
                                <Typography variant="body2" color={item.quantity > 1 || item.unit ? 'text.primary' : 'text.disabled'}>
                                  {item.quantity > 1 ? `${item.quantity}` : ''}
                                  {item.unit && (item.quantity > 1 ? ` ${item.unit}` : item.unit)}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell size="small" width={80} sx={{ py: 1, textAlign: 'right' }}>
                              {editingItemId === item.id ? (
                                <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                                  <IconButton size="small" onClick={handleEditSave} color="primary"><Check /></IconButton>
                                  <IconButton size="small" onClick={handleEditCancel}><Close /></IconButton>
                                </Box>
                              ) : (
                                <IconButton size="small" onClick={(e) => handleMenuOpen(e, item.id)}>
                                  <MoreVert />
                                </IconButton>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </AccordionDetails>
              </Accordion>
            )
          })}
        </Box>
      )}

      <Dialog open={addItemOpen} onClose={() => setAddItemOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Adicionar Item</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              fullWidth
              label="Nome do item"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
            />
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                fullWidth
                label="Quantidade"
                type="number"
                value={newItemQuantity}
                onChange={(e) => setNewItemQuantity(parseFloat(e.target.value) || 1)}
                sx={{ minWidth: 120 }}
              />
              <FormControl fullWidth size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Unidade</InputLabel>
                <Select
                  value={newItemUnit}
                  onChange={(e) => setNewItemUnit(e.target.value)}
                  displayEmpty
                  native
                >
                  <option value="" />
                  {commonUnits.map(u => <option key={u} value={u}>{u}</option>)}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Categoria (auto)</InputLabel>
                <Select
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  displayEmpty
                  label="Categoria"
                >
                  <MenuItem value=""><em>Automática</em></MenuItem>
                  {categoryNames.map(cat => (
                    <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            {newItemName && (
              <Typography variant="body2" color="text.secondary">
                Categoria sugerida: <strong>{autoCategorize(newItemName).name}</strong>
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => setAddItemOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleAddItem} disabled={addingItem || !newItemName.trim()}>
            {addingItem ? <CircularProgress size={20} color="inherit" /> : 'Adicionar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={importOpen} onClose={() => { setImportOpen(false); setImportText(''); setImportPreview([]); setImportFile(null); }} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography>Importar Itens</Typography>
            <IconButton onClick={() => { setImportOpen(false); setImportText(''); setImportPreview([]); setImportFile(null); }}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
            <Box>
              <Typography variant="body1" gutterBottom>Cole sua lista ou selecione um arquivo</Typography>
              <TextField
                fullWidth
                multiline
                rows={8}
                placeholder="Ex:\n2 kg Arroz\n1 L Leite\n6 un Ovos\nTomate\nCebola\n\nUm item por linha. Quantidade e unidade são opcionais."
                value={importText}
                onChange={(e) => handleImportTextChange(e.target.value)}
                label="Itens (um por linha)"
              />
              <Typography variant="caption" color="text.secondary">
                Formato: "quantidade unidade nome" ou apenas "nome". Ex: "2 kg Arroz", "1 L Leite", "Tomate"
              </Typography>
            </Box>
            
            <Divider />
            
            <Box>
              <Typography variant="body1" gutterBottom>Ou selecione um arquivo (.txt, .csv)</Typography>
              <input
                type="file"
                accept=".txt,.csv,.text"
                onChange={(e) => e.target.files?.[0] && handleImportFile(e.target.files[0])}
                style={{ display: 'none' }}
                id="file-import"
              />
              <label htmlFor="file-import">
                <Button variant="outlined" startIcon={<UploadFile />} component="span">
                  {importFile ? `Arquivo: ${importFile.name}` : 'Selecionar Arquivo'}
                </Button>
              </label>
              {importFile && (
                <Button size="small" onClick={() => { setImportFile(null); setImportText(''); setImportPreview([]); }}>
                  Remover arquivo
                </Button>
              )}
            </Box>

            {importPreview.length > 0 && (
              <Box>
                <Typography variant="h6" gutterBottom>Prévia ({importPreview.length} itens)</Typography>
                <TableContainer sx={{ maxHeight: 300 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Item</TableCell>
                        <TableCell>Qtd</TableCell>
                        <TableCell>Unidade</TableCell>
                        <TableCell>Categoria</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {importPreview.slice(0, 50).map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.name}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>{item.unit || '-'}</TableCell>
                          <TableCell>
                            <Chip label={item.category} size="small" variant="outlined" color="default" />
                          </TableCell>
                        </TableRow>
                      ))}
                      {importPreview.length > 50 && (
                        <TableRow>
                          <TableCell colSpan={4} align="center">
                            <Typography variant="body2" color="text.secondary">
                              ... e mais {importPreview.length - 50} itens
                            </Typography>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => { setImportOpen(false); setImportText(''); setImportPreview([]); setImportFile(null); }}>Cancelar</Button>
          <Button variant="contained" onClick={handleConfirmImport} disabled={importProcessing || importPreview.length === 0}>
            {importProcessing ? <CircularProgress size={20} color="inherit" /> : `Importar ${importPreview.length} itens`}
          </Button>
        </DialogActions>
      </Dialog>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        {menuItemId && (
          <>
            <MenuItemComp onClick={() => { handleEditStart(items.find(i => i.id === menuItemId)!); handleMenuClose() }}>
              <ListItemIcon><Edit /></ListItemIcon>
              <ListItemText>Editar</ListItemText>
            </MenuItemComp>
            <MenuItemComp onClick={() => { handleDeleteItem(menuItemId); handleMenuClose() }}>
              <ListItemIcon><Delete /></ListItemIcon>
              <ListItemText>Excluir</ListItemText>
            </MenuItemComp>
            <MenuItemComp onClick={() => { 
              const item = items.find(i => i.id === menuItemId)
              if (item) navigator.clipboard.writeText(`${item.quantity} ${item.unit} ${item.name}`.trim())
              handleMenuClose() 
            }}>
              <ListItemIcon><ContentCopy /></ListItemIcon>
              <ListItemText>Copiar</ListItemText>
            </MenuItemComp>
          </>
        )}
      </Menu>
    </Box>
  )
}

import { supabase } from '../lib/supabase'