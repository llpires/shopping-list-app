import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Box, AppBar, Toolbar, Typography, IconButton, Menu, MenuItem, Avatar, List, ListItemIcon, ListItemText, Divider, Drawer, ListItemButton, Collapse, useMediaQuery, useTheme, Button } from '@mui/material'
import { Menu as MenuIcon, Logout, Person, Group, ShoppingCart, Home, Add, ChevronRight } from '@mui/icons-material'
import { useAuth } from '../contexts/AuthContext'
import { useSupabase } from '../contexts/SupabaseContext'

export default function MainLayout() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile, signOut } = useAuth()
  const { getUserGroups } = useSupabase()
  
  const [mobileOpen, setMobileOpen] = useState(false)
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(true)
  const [groups, setGroups] = useState<any[]>([])
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null)
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null)

  useEffect(() => {
    loadGroups()
  }, [])

  const loadGroups = async () => {
    try {
      const data = await getUserGroups()
      setGroups(data)
      if (data.length > 0 && !activeGroupId) {
        setActiveGroupId(data[0].id)
      }
    } catch (err) {
      console.error('Error loading groups:', err)
    }
  }

  const handleDrawerToggle = () => {
    setDrawerOpen(!drawerOpen)
    if (!drawerOpen) setMobileOpen(false)
  }

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
  }

  const handleSignOut = async () => {
    handleMenuClose()
    await signOut()
    navigate('/auth')
  }

  const handleListClick = (listId: string) => {
    setDrawerOpen(false)
    navigate(`/list/${listId}`)
  }

  const toggleGroupExpand = (groupId: string) => {
    setExpandedGroup(prev => prev === groupId ? null : groupId)
  }

  const getCurrentPath = () => {
    if (location.pathname.startsWith('/list/')) return 'list'
    if (location.pathname === '/groups') return 'groups'
    if (location.pathname.startsWith('/group/')) return 'group'
    if (location.pathname === '/profile') return 'profile'
    return 'home'
  }

  const currentPath = getCurrentPath()

  const drawer = (
    <Box onClick={handleDrawerToggle} sx={{ textAlign: 'center', p: 2, borderBottom: 1, borderColor: 'divider' }}>
      <Avatar sx={{ width: 56, height: 56, mx: 'auto', mb: 1, bgcolor: 'primary.main' }}>
        {profile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
      </Avatar>
      <Typography variant="h6" component="div" sx={{ fontWeight: 600 }}>
        {profile?.full_name || user?.email?.split('@')[0] || 'Usuário'}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {user?.email || ''}
      </Typography>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="fixed" elevation={0} sx={{ zIndex: 1200 }}>
        <Toolbar>
          <IconButton edge="start" color="inherit" onClick={handleDrawerToggle} sx={{ mr: 1 }}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600, color: 'primary.dark' }}>
            🛒 Lista de Compras
          </Typography>
          {!isMobile && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <IconButton color="inherit" onClick={() => navigate('/groups')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Group />
                <Typography variant="body2" sx={{ display: 'none', '@media (min-width: 600px)': { display: 'inline' } }}>
                  Grupos
                </Typography>
              </IconButton>
              <IconButton color="inherit" onClick={() => navigate('/profile')}>
                <Person />
              </IconButton>
              <IconButton color="inherit" onClick={handleMenuOpen}>
                <Avatar
                  sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}
                  src={profile?.avatar_url}
                >
                  {profile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                </Avatar>
              </IconButton>
            </Box>
          )}
        </Toolbar>
      </AppBar>

      <Drawer
        variant={isMobile ? 'temporary' : 'persistent'}
        open={isMobile ? mobileOpen : drawerOpen}
        onClose={handleDrawerToggle}
        sx={{
          width: isMobile ? 280 : drawerOpen ? 280 : 72,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: isMobile ? 280 : drawerOpen ? 280 : 72,
            boxSizing: 'border-box',
            borderRight: 1,
            borderColor: 'divider',
            overflowX: 'hidden',
            transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: theme.transitions.duration.enteringScreen }),
          }
        }}
      >
        {drawer}
        <Divider />
        <List component="nav" sx={{ flexGrow: 1, p: 1 }}>
          {!isMobile && !drawerOpen ? (
            <Box sx={{ px: 1 }}>
              <ListItemButton
                onClick={() => navigate('/')}
                selected={currentPath === 'home'}
                sx={{ borderRadius: 2, mb: 0.5 }}
                aria-label="Início"
              >
                <ListItemIcon sx={{ minWidth: 40, justifyContent: 'center' }}><Home /></ListItemIcon>
              </ListItemButton>
              <ListItemButton
                onClick={() => navigate('/groups')}
                selected={currentPath === 'groups'}
                sx={{ borderRadius: 2, mb: 0.5 }}
                aria-label="Grupos"
              >
                <ListItemIcon sx={{ minWidth: 40, justifyContent: 'center' }}><Group /></ListItemIcon>
              </ListItemButton>
              <ListItemButton
                onClick={() => navigate('/profile')}
                selected={currentPath === 'profile'}
                sx={{ borderRadius: 2, mb: 0.5 }}
                aria-label="Perfil"
              >
                <ListItemIcon sx={{ minWidth: 40, justifyContent: 'center' }}><Person /></ListItemIcon>
              </ListItemButton>
            </Box>
          ) : (
            <>
              <ListItemButton onClick={() => navigate('/')} selected={currentPath === 'home'} sx={{ borderRadius: 2, mb: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 40 }}><Home /></ListItemIcon>
                <ListItemText primary="Início" />
              </ListItemButton>
              <ListItemButton onClick={() => navigate('/groups')} selected={currentPath === 'groups'} sx={{ borderRadius: 2, mb: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 40 }}><Group /></ListItemIcon>
                <ListItemText primary="Grupos" />
              </ListItemButton>
              {groups.map(group => (
                <Box key={group.id} sx={{ mb: 0.5 }}>
                  <ListItemButton
                    onClick={() => toggleGroupExpand(group.id)}
                    sx={{ borderRadius: 2, pl: drawerOpen || isMobile ? 2 : 0, pr: 1 }}
                    aria-expanded={expandedGroup === group.id}
                  >
                    <ListItemIcon sx={{ minWidth: 40, color: activeGroupId === group.id ? 'primary.main' : 'inherit' }}>
                      <ShoppingCart />
                    </ListItemIcon>
                    {drawerOpen && <ListItemText primary={group.name} />}
                    {drawerOpen && (
                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); toggleGroupExpand(group.id) }}>
                        {expandedGroup === group.id ? <ChevronRight sx={{ transform: 'rotate(90deg)' }} /> : <ChevronRight />}
                      </IconButton>
                    )}
                  </ListItemButton>
                  <Collapse in={expandedGroup === group.id} timeout="auto" unmountOnExit>
                    <Box sx={{ pl: drawerOpen || isMobile ? 4 : 0 }}>
                      {group.lists?.map((list: any) => (
                        <ListItemButton
                          key={list.id}
                          onClick={() => handleListClick(list.id)}
                          selected={location.pathname === `/list/${list.id}`}
                          sx={{ borderRadius: 2, py: 1, fontSize: '0.875rem' }}
                        >
                          <ListItemIcon sx={{ minWidth: 40, fontSize: 18 }}><ShoppingCart /></ListItemIcon>
                          <ListItemText primary={list.name} />
                          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                            {list.items_count || 0} itens
                          </Typography>
                        </ListItemButton>
                      ))}
                      <ListItemButton
                        onClick={(e) => { e.stopPropagation(); navigate(`/group/${group.id}`) }}
                        sx={{ borderRadius: 2, py: 1, color: 'primary.main' }}
                      >
                        <ListItemIcon sx={{ minWidth: 40, fontSize: 18 }}><Add /></ListItemIcon>
                        <ListItemText primary="Nova lista" />
                      </ListItemButton>
                    </Box>
                  </Collapse>
                </Box>
              ))}
              {groups.length === 0 && drawerOpen && (
                <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
                  <Typography variant="body2">Nenhum grupo ainda</Typography>
                  <Button variant="outlined" size="small" onClick={() => navigate('/groups')} sx={{ mt: 1 }}>
                    Criar grupo
                  </Button>
                </Box>
              )}
              <ListItemButton onClick={() => navigate('/profile')} selected={currentPath === 'profile'} sx={{ borderRadius: 2, mt: 1, mb: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 40 }}><Person /></ListItemIcon>
                <ListItemText primary="Perfil" />
              </ListItemButton>
            </>
          )}
        </List>
        <Divider />
        <List component="nav" sx={{ p: 1 }}>
          {!isMobile && !drawerOpen ? (
            <ListItemButton onClick={handleSignOut} sx={{ borderRadius: 2 }} aria-label="Sair">
              <ListItemIcon sx={{ minWidth: 40, justifyContent: 'center' }}><Logout /></ListItemIcon>
            </ListItemButton>
          ) : (
            <ListItemButton onClick={handleSignOut} sx={{ borderRadius: 2 }}>
              <ListItemIcon sx={{ minWidth: 40 }}><Logout /></ListItemIcon>
              <ListItemText primary="Sair" />
            </ListItemButton>
          )}
        </List>
      </Drawer>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => { handleMenuClose(); navigate('/profile') }}>
          <ListItemIcon><Person /></ListItemIcon>
          <ListItemText>Perfil</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { handleMenuClose(); navigate('/groups') }}>
          <ListItemIcon><Group /></ListItemIcon>
          <ListItemText>Grupos</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleSignOut}>
          <ListItemIcon><Logout /></ListItemIcon>
          <ListItemText>Sair</ListItemText>
        </MenuItem>
      </Menu>

      <Box component="main" sx={{ flexGrow: 1, p: 3, pt: isMobile ? 8 : 10, pb: isMobile ? 80 : 3 }}>
        <Outlet />
      </Box>

      {isMobile && (
        <Box
          sx={{ 
            position: 'fixed', 
            bottom: 0, 
            left: 0, 
            right: 0, 
            zIndex: 1100, 
            borderTop: 1, 
            borderColor: 'divider',
            bgcolor: 'background.paper'
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-around', py: 1 }}>
            <Button 
              variant={currentPath === 'home' ? 'contained' : 'text'} 
              onClick={() => navigate('/')}
              startIcon={<Home />}
              sx={{ fontSize: '0.75rem' }}
            >
              Início
            </Button>
            <Button 
              variant={currentPath === 'groups' ? 'contained' : 'text'} 
              onClick={() => navigate('/groups')}
              startIcon={<Group />}
              sx={{ fontSize: '0.75rem' }}
            >
              Grupos
            </Button>
            <Button 
              variant={currentPath === 'profile' ? 'contained' : 'text'} 
              onClick={() => navigate('/profile')}
              startIcon={<Person />}
              sx={{ fontSize: '0.75rem' }}
            >
              Perfil
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  )
}