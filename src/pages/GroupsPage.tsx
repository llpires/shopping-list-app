import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Box, Card, CardContent, CardActions, Typography, Button, IconButton, 
  Avatar, CircularProgress, Alert, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, List, ListItem, ListItemButton, 
  ListItemIcon, ListItemText, ListItemAvatar, Divider, Menu, MenuItem
} from '@mui/material'
import { 
  Add, Group, People, Edit, Delete, PersonAdd, ChevronRight, 
  CheckCircle, MoreVert, Settings, Share, Mail, PersonRemove
} from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'
import { useSupabase } from '../contexts/SupabaseContext'

export default function GroupsPage() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { getUserGroups, createGroup, deleteGroup, getGroupMembers, removeMember, createInvite, getGroupInvites, cancelInvite } = useSupabase()
  
  const [groups, setGroups] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [newGroupDesc, setNewGroupDesc] = useState('')
  const [error, setError] = useState<string | null>(null)
  
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteGroupId, setInviteGroupId] = useState<string | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [menuGroupId, setMenuGroupId] = useState<string | null>(null)

  useEffect(() => {
    loadGroups()
  }, [])

  const loadGroups = async () => {
    try {
      setLoading(true)
      const data = await getUserGroups()
      setGroups(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return
    setCreating(true)
    try {
      const { data, error } = await createGroup(newGroupName.trim(), newGroupDesc.trim() || undefined)
      if (error) throw error
      if (data) {
        setGroups(prev => [data, ...prev])
        setNewGroupName('')
        setNewGroupDesc('')
        setCreating(false)
        navigate(`/group/${data.id}`)
      }
    } catch (err: any) {
      setError(err.message)
      setCreating(false)
    }
  }

  const handleDeleteGroup = async (groupId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este grupo? Todos os dados serão perdidos.')) return
    try {
      const { error } = await deleteGroup(groupId)
      if (error) throw error
      setGroups(prev => prev.filter(g => g.id !== groupId))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleOpenInvite = (groupId: string) => {
    setInviteGroupId(groupId)
    setInviteEmail('')
    setInviteOpen(true)
  }

  const handleSendInvite = async () => {
    if (!inviteEmail.trim() || !inviteGroupId) return
    setInviteLoading(true)
    try {
      const { error } = await createInvite(inviteGroupId, inviteEmail.trim())
      if (error) throw error
      setInviteOpen(false)
      setInviteGroupId(null)
      setInviteEmail('')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setInviteLoading(false)
    }
  }

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, groupId: string) => {
    setMenuAnchor(event.currentTarget)
    setMenuGroupId(groupId)
  }

  const handleMenuClose = () => {
    setMenuAnchor(null)
    setMenuGroupId(null)
  }

  const handleLeaveGroup = async (groupId: string) => {
    if (!window.confirm('Tem certeza que deseja sair deste grupo?')) return
    handleMenuClose()
    try {
      const { leaveGroup } = useSupabase()
      const { error } = await leaveGroup(groupId)
      if (error) throw error
      setGroups(prev => prev.filter(g => g.id !== groupId))
    } catch (err: any) {
      setError(err.message)
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            Meus Grupos
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {groups.length} grupo{groups.length !== 1 ? 's' : ''}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => setCreating(true)}>
          Novo Grupo
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}

      {creating && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Criar Novo Grupo</Typography>
            <TextField
              fullWidth
              label="Nome do grupo"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              autoFocus
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Descrição (opcional)"
              multiline
              rows={3}
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
            />
          </CardContent>
          <CardActions sx={{ justifyContent: 'flex-end' }}>
            <Button onClick={() => { setCreating(false); setNewGroupName(''); setNewGroupDesc('') }}>Cancelar</Button>
            <Button variant="contained" onClick={handleCreateGroup} disabled={creating || !newGroupName.trim()}>
              {creating ? <CircularProgress size={20} color="inherit" /> : 'Criar Grupo'}
            </Button>
          </CardActions>
        </Card>
      )}

      {groups.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 6 }}>
          <CardContent>
            <Group sx={{ fontSize: 64, color: 'text.disabled', mx: 'auto', mb: 2 }} />
            <Typography variant="h6" gutterBottom>Nenhum grupo ainda</Typography>
            <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Crie um grupo para compartilhar listas de compras com sua família
            </Typography>
            <Button variant="contained" startIcon={<Add />} onClick={() => setCreating(true)} sx={{ mt: 1 }}>
              Criar primeiro grupo
            </Button>
          </CardContent>
        </Card>
      ) : (
        <List sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {groups.map(group => (
            <Card key={group.id} sx={{ overflow: 'hidden' }}>
              <CardContent sx={{ p: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{ width: 56, height: 56, bgcolor: 'primary.main' }}>
                    <Group />
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {group.name}
                      </Typography>
                      <IconButton size="small" onClick={(e) => handleMenuOpen(e, group.id)}>
                        <MoreVert />
                      </IconButton>
                    </Box>
                    {group.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {group.description}
                      </Typography>
                    )}
                    <Typography variant="caption" color="text.secondary">
                      Criado em {new Date(group.created_at).toLocaleDateString('pt-BR')}
                    </Typography>
                  </Box>
                  <Button 
                    variant="contained" 
                    startIcon={<ChevronRight />} 
                    onClick={() => navigate(`/group/${group.id}`)}
                    disabled={loading}
                  >
                    Acessar
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))}
        </List>
      )}

      <Dialog open={creating} onClose={() => { setCreating(false); setNewGroupName(''); setNewGroupDesc(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>Criar Novo Grupo</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              fullWidth
              label="Nome do grupo"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              autoFocus
            />
            <TextField
              fullWidth
              label="Descrição (opcional)"
              multiline
              rows={3}
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => { setCreating(false); setNewGroupName(''); setNewGroupDesc('') }}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreateGroup} disabled={creating || !newGroupName.trim()}>
            {creating ? <CircularProgress size={20} color="inherit" /> : 'Criar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={inviteOpen} onClose={() => { setInviteOpen(false); setInviteGroupId(null); setInviteEmail(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>Convidar para o Grupo</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              fullWidth
              label="E-mail do convidado"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              autoFocus
            />
            <Typography variant="body2" color="text.secondary">
              O convidado receberá um link para entrar no grupo. O link expira em 7 dias.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => { setInviteOpen(false); setInviteGroupId(null); setInviteEmail(''); }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSendInvite} disabled={inviteLoading || !inviteEmail.trim()}>
            {inviteLoading ? <CircularProgress size={20} color="inherit" /> : 'Enviar Convite'}
          </Button>
        </DialogActions>
      </Dialog>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        {menuGroupId && (
          <>
            <MenuItem onClick={() => { navigate(`/group/${menuGroupId}`); handleMenuClose() }}>
              <ListItemIcon><Settings /></ListItemIcon>
              <ListItemText>Gerenciar Grupo</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => { handleOpenInvite(menuGroupId!); handleMenuClose() }}>
              <ListItemIcon><PersonAdd /></ListItemIcon>
              <ListItemText>Convidar Membros</ListItemText>
            </MenuItem>
            <Divider />
            <MenuItem onClick={() => { handleLeaveGroup(menuGroupId!); }} color="error">
              <ListItemIcon><PersonRemove /></ListItemIcon>
              <ListItemText>Sair do Grupo</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => { handleDeleteGroup(menuGroupId!); handleMenuClose() }} color="error">
              <ListItemIcon><Delete /></ListItemIcon>
              <ListItemText>Excluir Grupo</ListItemText>
            </MenuItem>
          </>
        )}
      </Menu>
    </Box>
  )
}