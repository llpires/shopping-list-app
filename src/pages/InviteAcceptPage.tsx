import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box, Card, CardContent, Typography, Button, Alert, CircularProgress } from '@mui/material'
import { CheckCircle, Error as ErrorIcon, Mail } from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'
import { useSupabase } from '../contexts/SupabaseContext'
import { supabase } from '../lib/supabase'

export default function InviteAcceptPage() {
  const navigate = useNavigate()
  const { token } = useParams<{ token: string }>()
  const { user, loading: authLoading } = useAuth()
  const { acceptInvite } = useSupabase()
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'auth_required'>('loading')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [inviteEmail, setInviteEmail] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setErrorMsg('Token de convite inválido')
      return
    }
    checkInvite(token)
  }, [token])

  const checkInvite = async (inviteToken: string) => {
    try {
      const { data, error } = await supabase
        .from('group_invites')
        .select('email, status, expires_at, groups(name)')
        .eq('token', inviteToken)
        .single()

      if (error || !data) throw new Error('Convite não encontrado')

      if (data.status !== 'pending') {
        setStatus('error')
        setErrorMsg(`Este convite já foi ${data.status === 'accepted' ? 'aceito' : data.status === 'declined' ? 'recusado' : 'expirado'}`)
        return
      }

      if (new Date(data.expires_at) < new Date()) {
        setStatus('error')
        setErrorMsg('Este convite expirou')
        return
      }

      setInviteEmail(data.email)

      if (user) {
        if (user.email?.toLowerCase() === data.email.toLowerCase()) {
          setStatus('loading')
          await handleAccept()
        } else {
          setStatus('auth_required')
        }
      } else {
        setStatus('auth_required')
      }
    } catch (err: any) {
      setStatus('error')
      setErrorMsg(err.message)
    }
  }

  const handleAccept = async () => {
    setProcessing(true)
    try {
      const { error } = await acceptInvite(token!)
      if (error) throw error
      setStatus('success')
      setTimeout(() => navigate('/groups'), 2000)
    } catch (err: any) {
      setStatus('error')
      setErrorMsg(err.message)
    } finally {
      setProcessing(false)
    }
  }

  const LoadingScreen = () => (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Box sx={{ textAlign: 'center' }}>
        <CircularProgress sx={{ mb: 2 }} />
        <Typography>Carregando convite...</Typography>
      </Box>
    </Box>
  )

  const SuccessScreen = () => (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Card sx={{ maxWidth: 400, width: '100%' }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <CheckCircle sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
          <Typography variant="h5" gutterBottom>Convite aceito!</Typography>
          <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>Você agora faz parte do grupo. Redirecionando...</Typography>
          <CircularProgress sx={{ mt: 3 }} size={24} />
        </CardContent>
      </Card>
    </Box>
  )

  const ErrorScreen = () => (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Card sx={{ maxWidth: 400, width: '100%' }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <ErrorIcon sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
          <Typography variant="h5" gutterBottom>Não foi possível aceitar</Typography>
          <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>{errorMsg}</Typography>
          <Button variant="contained" onClick={() => navigate('/auth')}>Ir para login</Button>
        </CardContent>
      </Card>
    </Box>
  )

  const AuthRequiredScreen = () => (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Card sx={{ maxWidth: 400, width: '100%' }}>
        <CardContent sx={{ p: 4, textAlign: 'center' }}>
          <Mail sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
          <Typography variant="h5" gutterBottom>Convite para {inviteEmail}</Typography>
          <Typography color="text.secondary" sx={{ display: 'block', mt: 1 }}>Para aceitar este convite, você precisa estar logado com este e-mail.</Typography>
          <Box sx={{ display: 'flex', gap: 2, mt: 3, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button variant="contained" size="large" onClick={() => navigate('/auth', { state: { from: { pathname: `/invite/${token}` } } })}>
              Entrar
            </Button>
            <Button variant="outlined" size="large" onClick={() => navigate('/auth', { state: { from: { pathname: `/invite/${token}` } } })}>
              Cadastrar
            </Button>
          </Box>
          {errorMsg && <Alert severity="error" sx={{ mt: 2 }}>{errorMsg}</Alert>}
        </CardContent>
      </Card>
    </Box>
  )

  if (authLoading) return <LoadingScreen />

  switch (status) {
    case 'loading': return <LoadingScreen />
    case 'success': return <SuccessScreen />
    case 'error': return <ErrorScreen />
    case 'auth_required': return <AuthRequiredScreen />
  }
}