import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  Box, Card, CardContent, CardActions, Typography, Button, IconButton, 
  Avatar, CircularProgress, Alert, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, Chip, List, ListItem, ListItemButton, 
  ListItemIcon, ListItemText, ListItemAvatar, Divider, Menu, MenuItem,
  Tabs, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  FormControl, InputLabel, Select, MenuItem as SelectMenuItem
} from '@mui/material'
import { 
  Add, Group, People, Edit, Delete, PersonAdd, ChevronRight, 
  CheckCircle, MoreVert, Settings, Share, Mail, PersonRemove, 
  ShoppingCart, ArrowBack, AdminPanelSettings, Block
} from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'
import { useSupabase } from '../contexts/SupabaseContext'
import { supabase } from '../lib/supabase'

export default function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>()
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { 
    getGroupMembers, updateMemberRole, removeMember, leaveGroup,
    getGroupLists, createList, deleteList, createInvite, getGroupInvites, cancelInvite,
    updateGroup
  } = useSupabase()
  
  const [group, setGroup] = useState<any>(null)
  const [members, setMembers] = useState<any[]>([])
  const [lists, setLists] = useState<any[]>([])
  const [invites, setInvites] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState(0)
  const [error, setError] = useState<string | null>(null)
  
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [createListOpen, setCreateListOpen] = useState(false)
  const [newListName, setNewListName] = useState('')
  const [creatingList, setCreatingList] = useState(false)
  const [editGroupOpen, setEditGroupOpen] = useState(false)
  const [editGroupName, setEditGroupName] = useState('')
  const [editGroupDesc, setEditGroupDesc] = useState('')
  
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuMemberId, setMenuMemberId] = useState<string | null>(null)
  const [menuMemberRole, setMenuMemberRole] = useState<'admin' | 'member'>('member')

  useEffect(() => {
    if (!groupId) return
    loadGroupData()
  }, [groupId])

  const loadGroupData = async () => {
    try {
      setLoading(true)
      const [groupData, membersData, listsData, invitesData] = await Promise.all([
        supabase.from('groups').select('*').eq('id', groupId).single(),
        getGroupMembers(groupId!),
        getGroupLists(groupId!),
        getGroupInvites(groupId!)
      ])
      if (groupData.data) setGroup(groupData.data)
      setMembers(membersData)
      setLists(listsData)
      setInvites(invitesData)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateList = async () => {
    if (!newListName.trim() || !groupId) return
    setCreatingList(true)
    try {
      const { data, error } = await createList(groupId, newListName.trim())
      if (error) throw error
      if (data) {
        setLists(prev => [data, ...prev])
        setNewListName('')
        setCreateListOpen(false)
        navigate(`/list/${data.id}`)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setCreatingList(false)
    }
  }

  const handleDeleteList = async (listId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta lista?')) return
    try {
      const { error } = await deleteList(listId)
      if (error) throw error
      setLists(prev => prev.filter(l => l.id !== listId))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleSendInvite = async () => {
    if (!inviteEmail.trim() || !groupId) return
    setInviteLoading(true)
    try {
      const { error } = await createInvite(groupId, inviteEmail.trim())
      if (error) throw error
      setInviteOpen(false)
      setInviteEmail('')
      loadGroupData()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setInviteLoading(false)
    }
  }

  const handleCancelInvite = async (inviteId: string) => {
    try {
      const { error } = await cancelInvite(inviteId)
      if (error) throw error
      setInvites(prev => prev.filter(i => i.id !== inviteId))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleUpdateRole = async (memberId: string, newRole: 'admin' | 'member') => {
    try {
      const { error } = await updateMemberRole(groupId!, memberId, newRole)
      if (error) throw error
      setMembers(prev => prev.map(m => m.user_id === memberId ? { ...m, role: newRole } : m))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm('Tem certeza que deseja remover este membro?')) return
    try {
      const { error } = await removeMember(groupId!, memberId)
      if (error) throw error
      setMembers(prev => prev.filter(m => m.user_id !== memberId))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleLeaveGroup = async () => {
    if (!window.confirm('Tem certeza que deseja sair deste grupo?')) return
    try {
      const { error } = await leaveGroup(groupId!)
      if (error) throw error
      navigate('/groups')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleEditGroup = async () => {
    if (!editGroupName.trim()) return
    try {
      const { error } = await updateGroup(groupId!, { name: editGroupName.trim(), description: editGroupDesc.trim() || null })
      if (error) throw error
      setGroup(prev => ({ ...prev, name: editGroupName.trim(), description: editGroupDesc.trim() }))
      setEditGroupOpen(false)
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, memberId: string, role: 'admin' | 'member') => {
    setMenuAnchor(event.currentTarget)
    setMenuMemberId(memberId)
    setMenuMemberRole(role)
  }

  const handleMenuClose = () => {
    setMenuAnchor(null)
    setMenuMemberId(null)
  }

  const isCurrentUserAdmin = members.find(m => m.user_id === profile?.id)?.role === 'admin'
  const currentUserIsMember = members.some(m => m.user_id === profile?.id)

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (!group) {
    return (
      <Box sx={{ maxWidth: 800, mx: 'auto', textAlign: 'center', py: 6 }}>
        <Alert severity="error">Grupo não encontrado</Alert>
        <Button variant="contained" startIcon={<ArrowBack />} onClick={() => navigate('/groups')}>
          Voltar aos Grupos
        </Button>
      </Box>
    )
  }

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <IconButton onClick={() => navigate(-1)} aria-label="Voltar">
          <ArrowBack />
        </IconButton>
        <Avatar sx={{ width: 56, height: 56, bgcolor: 'primary.main' }}>
          <Group />
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>{group.name}</Typography>
            {isCurrentUserAdmin && (
              <IconButton size="small" onClick={() => { setEditGroupName(group.name); setEditGroupDesc(group.description || ''); setEditGroupOpen(true) }}>
                <Edit />
              </IconButton>
            )}
          </Box>
          {group.description && <Typography variant="body2" color="text.secondary">{group.description}</Typography>}
          <Typography variant="caption" color="text.secondary">
            {members.length} membro{members.length !== 1 ? 's' : ''} • {lists.length} lista{lists.length !== 1 ? 's' : ''}
          </Typography>
        </Box>
        {currentUserIsMember && (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" startIcon={<Add />} onClick={() => setCreateListOpen(true)}>
              Nova Lista
            </Button>
            <Button variant="contained" startIcon={<PersonAdd />} onClick={() => setInviteOpen(true)}>
              Convidar
            </Button>
          </Box>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label={`Listas (${lists.length})`} icon={<ShoppingCart />} />
        <Tab label={`Membros (${members.length})`} icon={<People />} />
        <Tab label={`Convites (${invites.length})`} icon={<Mail />} />
      </Tabs>

      {tab === 0 && (
        <Box>
          {lists.length === 0 ? (
            <Card sx={{ textAlign: 'center', py: 6 }}>
              <CardContent>
                <ShoppingCart sx={{ fontSize: 64, color: 'text.disabled', mx: 'auto', mb: 2 }} />
                <Typography variant="h6" gutterBottom>Nenhuma lista neste grupo</Typography>
                <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Crie a primeira lista de compras compartilhada
                </Typography>
                <Button variant="contained" startIcon={<Add />} onClick={() => setCreateListOpen(true)} sx={{ mt: 1 }}>
                  Criar lista
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              {lists.map(list => (
                <Card key={list.id} sx={{ flex: '1 1 280px', minWidth: 280, height: '100%' }}>
                  <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, flexGrow: 1, pr: 2 }}>{list.name}</Typography>
                      {isCurrentUserAdmin && (
                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDeleteList(list.id) }}>
                          <Delete />
                        </IconButton>
                      )}
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      Atualizada em {new Date(list.updated_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'flex-end' }}>
                    <Button size="small" onClick={() => navigate(`/list/${list.id}`)}>Abrir</Button>
                  </CardActions>
                </Card>
              ))}
            </Box>
          )}
        </Box>
      )}

      {tab === 1 && (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Membro</TableCell>
                  <TableCell>Papel</TableCell>
                  <TableCell>Entrou em</TableCell>
                  <TableCell align="right">Ações</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {members.map(member => (
                  <TableRow key={member.user_id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main' }}>
                          {member.profiles?.full_name?.charAt(0).toUpperCase() || member.profiles?.email?.charAt(0).toUpperCase() || 'U'}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {member.profiles?.full_name || member.profiles?.email?.split('@')[0] || 'Usuário'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {member.profiles?.email}
                          </Typography>
                        </Box>
                        {member.user_id === profile?.id && <Chip label="Você" size="small" color="primary" variant="outlined" />}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={member.role === 'admin' ? 'Admin' : 'Membro'} 
                        color={member.role === 'admin' ? 'primary' : 'default'} 
                        size="small" 
                        variant="outlined"
                        icon={member.role === 'admin' ? <AdminPanelSettings fontSize="small" /> : <People fontSize="small" />}
                      />
                    </TableCell>
                    <TableCell>
                      {new Date(member.joined_at).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell align="right">
                      {isCurrentUserAdmin && member.user_id !== profile?.id && (
                        <IconButton size="small" onClick={(e) => handleMenuOpen(e, member.user_id, member.role)}>
                          <MoreVert />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {currentUserIsMember && !isCurrentUserAdmin && (
            <CardActions sx={{ px: 2, py: 1, borderTop: 1, borderColor: 'divider' }}>
              <Button color="error" startIcon={<PersonRemove />} onClick={handleLeaveGroup}>
                Sair do Grupo
              </Button>
            </CardActions>
          )}
        </Card>
      )}

      {tab === 2 && (
        <Box>
          {invites.length === 0 ? (
            <Card sx={{ textAlign: 'center', py: 6 }}>
              <CardContent>
                <Mail sx={{ fontSize: 64, color: 'text.disabled', mx: 'auto', mb: 2 }} />
                <Typography variant="h6" gutterBottom>Nenhum convite pendente</Typography>
                <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Convide novos membros para o grupo
                </Typography>
                <Button variant="contained" startIcon={<PersonAdd />} onClick={() => setInviteOpen(true)} sx={{ mt: 1 }}>
                  Convidar
                </Button>
              </CardContent>
            </Card>
          ) : (
            <List>
              {invites.map(invite => (
                <ListItem key={invite.id} sx={{ py: 1.5 }}>
                  <ListItemAvatar>
                    <Avatar color="primary"><Mail /></Avatar>
                  </ListItemAvatar>
                  <ListItemText 
                    primary={invite.email} 
                    secondary={invite.status === 'pending' 
                      ? `Pendente • Expira em ${new Date(invite.expires_at).toLocaleDateString('pt-BR')}`
                      : invite.status
                    }
                  />
                  {invite.status === 'pending' && (
                    <IconButton size="small" onClick={() => handleCancelInvite(invite.id)}>
                      <Delete />
                    </IconButton>
                  )}
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      )}

      <Dialog open={createListOpen} onClose={() => { setCreateListOpen(false); setNewListName(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>Nova Lista de Compras</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Nome da lista"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleCreateList()}
          />
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => { setCreateListOpen(false); setNewListName(''); }}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreateList} disabled={creatingList || !newListName.trim()}>
            {creatingList ? <CircularProgress size={20} color="inherit" /> : 'Criar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={inviteOpen} onClose={() => { setInviteOpen(false); setInviteEmail(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>Convidar Membro</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="E-mail do convidado"
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            autoFocus
          />
          <Typography variant="body2" color="text.secondary">
            O convite expira em 7 dias. O convidado precisará criar uma conta ou fazer login.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => { setInviteOpen(false); setInviteEmail(''); }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSendInvite} disabled={inviteLoading || !inviteEmail.trim()}>
            {inviteLoading ? <CircularProgress size={20} color="inherit" /> : 'Enviar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editGroupOpen} onClose={() => { setEditGroupOpen(false); setEditGroupName(''); setEditGroupDesc(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>Editar Grupo</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              fullWidth
              label="Nome do grupo"
              value={editGroupName}
              onChange={(e) => setEditGroupName(e.target.value)}
              autoFocus
            />
            <TextField
              fullWidth
              label="Descrição"
              multiline
              rows={3}
              value={editGroupDesc}
              onChange={(e) => setEditGroupDesc(e.target.value)}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => { setEditGroupOpen(false); setEditGroupName(''); setEditGroupDesc(''); }}>Cancelar</Button>
          <Button variant="contained" onClick={handleEditGroup} disabled={!editGroupName.trim()}>Salvar</Button>
        </DialogActions>
      </Dialog>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={handleMenuClose}>
        {menuMemberId && (
          <>
            {menuMemberRole === 'member' && (
              <MenuItem onClick={() => { handleUpdateRole(menuMemberId!, 'admin'); handleMenuClose() }}>
                <ListItemIcon><AdminPanelSettings /></ListItemIcon>
                <ListItemText>Tornar Admin</ListItemText>
              </MenuItem>
            )}
            {menuMemberRole === 'admin' && (
              <MenuItem onClick={() => { handleUpdateRole(menuMemberId!, 'member'); handleMenuClose() }}>
                <ListItemIcon><Block /></ListItemIcon>
                <ListItemText>Remover Admin</ListItemText>
              </MenuItem>
            )}
            <Divider />
            <MenuItem onClick={() => { handleRemoveMember(menuMemberId!); handleMenuClose() }} color="error">
              <ListItemIcon><PersonRemove /></ListItemIcon>
              <ListItemText>Remover do Grupo</ListItemText>
            </MenuItem>
          </>
        )}
      </Menu>
    </Box>
  )
}