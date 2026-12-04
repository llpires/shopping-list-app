import { useState } from 'react'
import { 
  Box, Card, CardContent, CardActions, Typography, Button, IconButton, 
  Avatar, CircularProgress, Alert, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, Chip, List, ListItem, ListItemButton, 
  ListItemIcon, ListItemText, ListItemAvatar, Divider, FormControl, 
  InputLabel, Select, MenuItem, Tabs, Tab
} from '@mui/material'
import { 
  Person, Edit, Settings, Lock, Email, Phone, CameraAlt, Save, 
  Cancel, Palette, Notifications, Delete, Logout
} from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

export default function ProfilePage() {
  const { profile, user, updateProfile, signOut } = useAuth()
  const [editMode, setEditMode] = useState(false)
  const [editName, setEditName] = useState(profile?.full_name || '')
  const [editEmail, setEditEmail] = useState(user?.email || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [tab, setTab] = useState(0)
  
  const [passwordDialog, setPasswordDialog] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      setError('Nome é obrigatório')
      return
    }
    setSaving(true)
    try {
      const { error } = await updateProfile({ full_name: editName.trim() })
      if (error) throw error
      setEditMode(false)
      setSuccess('Perfil atualizado')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      setError('As senhas não coincidem')
      return
    }
    if (newPassword.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres')
      return
    }
    setChangingPassword(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      setPasswordDialog(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setSuccess('Senha alterada com sucesso')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setChangingPassword(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
  }

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>Perfil</Typography>
        {!editMode && (
          <Button variant="outlined" startIcon={<Edit />} onClick={() => { setEditName(profile?.full_name || ''); setEditMode(true) }}>
            Editar
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess(null)}>{success}</Alert>}

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3, textAlign: 'center' }}>
          <Avatar 
            sx={{ width: 100, height: 100, mx: 'auto', mb: 2, bgcolor: 'primary.main', fontSize: 36 }}
            src={profile?.avatar_url}
          >
            {profile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
          </Avatar>
          
          {editMode ? (
            <TextField
              fullWidth
              label="Nome completo"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleSaveProfile()}
            />
          ) : (
            <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
              {profile?.full_name || 'Sem nome'}
            </Typography>
          )}
          
          <Typography variant="body1" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            {user?.email || ''}
          </Typography>
          
          {profile?.created_at && (
            <Typography variant="caption" color="text.secondary">
              Membro desde {new Date(profile.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </Typography>
          )}

          {editMode && (
            <CardActions sx={{ justifyContent: 'center', mt: 2 }}>
              <Button onClick={() => { setEditMode(false); setEditName(profile?.full_name || '') }}>Cancelar</Button>
              <Button variant="contained" onClick={handleSaveProfile} disabled={saving}>
                {saving ? <CircularProgress size={20} color="inherit" /> : 'Salvar'}
              </Button>
            </CardActions>
          )}
        </CardContent>
      </Card>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Conta" icon={<Person />} />
        <Tab label="Segurança" icon={<Lock />} />
        <Tab label="Preferências" icon={<Settings />} />
      </Tabs>

      {tab === 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Informações da Conta</Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                fullWidth
                label="Nome completo"
                value={profile?.full_name || ''}
                disabled
              />
              <TextField
                fullWidth
                label="E-mail"
                type="email"
                value={user?.email || ''}
                disabled
              />
              <TextField
                fullWidth
                label="ID do usuário"
                value={user?.id || ''}
                disabled
              />
            </Box>

            <Divider sx={{ my: 2 }} />
            
            <Typography variant="h6" gutterBottom>Ações</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Button variant="outlined" startIcon={<Lock />} onClick={() => setPasswordDialog(true)}>
                Alterar Senha
              </Button>
              <Button variant="outlined" color="error" startIcon={<Logout />} onClick={handleSignOut}>
                Sair da Conta
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Segurança</Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Typography variant="body1" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Sua conta está protegida com autenticação Supabase. A sessão é renovada automaticamente.
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
              <Button variant="outlined" startIcon={<Lock />} onClick={() => setPasswordDialog(true)}>
                Alterar Senha
              </Button>
              <Typography variant="caption" color="text.secondary">
                A senha deve ter pelo menos 6 caracteres
              </Typography>
            </Box>
          </CardContent>
        </Card>
      )}

      {tab === 2 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Preferências</Typography>
            <Divider sx={{ mb: 2 }} />
            
            <Typography variant="body1" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Configurações de preferências do app (tema, notificações, etc.) serão adicionadas em breve.
            </Typography>

            <Box sx={{ mt: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Tema</InputLabel>
                <Select defaultValue="system" label="Tema">
                  <MenuItem value="system">Sistema</MenuItem>
                  <MenuItem value="light">Claro</MenuItem>
                  <MenuItem value="dark">Escuro</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </CardContent>
        </Card>
      )}

      <Dialog open={passwordDialog} onClose={() => { setPasswordDialog(false); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>Alterar Senha</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              fullWidth
              label="Senha atual"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoFocus
            />
            <TextField
              fullWidth
              label="Nova senha"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              helperText="Mínimo 6 caracteres"
            />
            <TextField
              fullWidth
              label="Confirmar nova senha"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={newPassword !== confirmPassword && confirmPassword.length > 0}
              helperText={newPassword !== confirmPassword && confirmPassword.length > 0 ? 'As senhas não coincidem' : ''}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={() => { setPasswordDialog(false); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); }}>Cancelar</Button>
          <Button variant="contained" onClick={handleChangePassword} disabled={changingPassword || newPassword.length < 6 || newPassword !== confirmPassword}>
            {changingPassword ? <CircularProgress size={20} color="inherit" /> : 'Alterar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}