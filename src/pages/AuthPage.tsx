import { useState } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { Box, Card, CardContent, TextField, Button, Typography, Alert, Tabs, Tab, InputAdornment, IconButton, CircularProgress } from '@mui/material'
import { Visibility, VisibilityOff, Email, Lock, Person, ArrowForward } from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'

export default function AuthPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signUp, signIn } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const from = (location.state as any)?.from?.pathname || '/'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (isLogin) {
        const { error } = await signIn(email, password)
        if (error) throw error
      } else {
        if (!fullName.trim()) throw new Error('Nome completo é obrigatório')
        const { error } = await signUp(email, password, fullName.trim())
        if (error) throw error
      }
      navigate(from, { replace: true })
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: 'background.default' }}>
      <Card sx={{ maxWidth: 420, width: '100%', mt: 4, mb: 4 }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mb: 1 }}>
              🛒 Lista de Compras
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {isLogin ? 'Entre na sua conta' : 'Crie sua conta para começar'}
            </Typography>
          </Box>

          <Tabs value={isLogin ? 'login' : 'register'} onChange={(_, v) => setIsLogin(v === 'login')} sx={{ mb: 3 }}>
            <Tab label="Entrar" value="login" />
            <Tab label="Cadastrar" value="register" />
          </Tabs>

          {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <TextField
                fullWidth
                label="Nome completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start"><Person /></InputAdornment>
                  }
                }}
                sx={{ mb: 2 }}
              />
            )}

            <TextField
              fullWidth
              label="E-mail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><Email /></InputAdornment>
                }
              }}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Senha"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><Lock /></InputAdornment>,
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  )
                }
              }}
              sx={{ mb: 3 }}
            />

            <Button
              type="submit"
              fullWidth
              size="large"
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <ArrowForward />}
            >
              {isLogin ? 'Entrar' : 'Cadastrar'}
            </Button>
          </form>

          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              {isLogin ? (
                <>
                  Esqueceu a senha? <Link to="/reset-password" style={{ color: 'inherit' }}> Recuperar</Link>
                </>
              ) : (
                'Ao cadastrar, você concorda com nossos termos de uso'
              )}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}