import {
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Divider,
  Avatar,
  Tooltip,
  IconButton,
} from '@mui/material';
import {
  ShoppingBag,
  FolderKanban,
  FileSpreadsheet,
  Settings as SettingsIcon,
  Store,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

type TabType = 'orders' | 'catalog' | 'import' | 'settings';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, collapsed, onToggleCollapse }: SidebarProps) {
  const menuItems = [
    { id: 'orders', label: 'Заказы', icon: <ShoppingBag size={20} /> },
    { id: 'catalog', label: 'Каталог товаров', icon: <FolderKanban size={20} /> },
    { id: 'import', label: 'Импорт / Экспорт', icon: <FileSpreadsheet size={20} /> },
    { id: 'settings', label: 'Настройки точки', icon: <SettingsIcon size={20} /> },
  ] as const;

  return (
    <Box
      sx={{
        width: collapsed ? 72 : 280,
        height: '100vh',
        backgroundColor: '#0F0F10',
        borderRight: '1px solid #252528',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 1200,
        transition: 'width 0.25s ease',
        overflow: 'hidden',
      }}
    >
      {/* Brand Header */}
      <Box
        sx={{
          px: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          gap: 1,
          background: 'linear-gradient(135deg, rgba(250, 209, 24, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
          minHeight: 68,
          flexShrink: 0,
          transition: 'justify-content 0s',
        }}
      >
        {/* Logo group — весь блок сжимается до 0 при коллапсе */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            overflow: 'hidden',
            maxWidth: collapsed ? 0 : 220,
            opacity: collapsed ? 0 : 1,
            transition: 'max-width 0.25s ease, opacity 0.15s ease',
            flexShrink: 0,
          }}
        >
          <Avatar
            sx={{
              bgcolor: '#FAD118',
              color: '#000000',
              fontWeight: 'bold',
              width: 36,
              height: 36,
              flexShrink: 0,
            }}
          >
            <Store size={20} />
          </Avatar>
          <Box sx={{ whiteSpace: 'nowrap' }}>
            <Typography sx={{ color: '#FFFFFF', fontWeight: 800, fontSize: '1rem', letterSpacing: 0.5, lineHeight: 1.3 }}>
              DARK STORE
            </Typography>
            <Typography variant="caption" sx={{ color: '#10B981', fontWeight: 600, display: 'block' }}>
              Панель управления
            </Typography>
          </Box>
        </Box>

        {/* Кнопка тоггл — единственный элемент в центре когда свёрнуто */}
        <Tooltip title={collapsed ? 'Развернуть меню' : 'Свернуть меню'} placement="right">
          <IconButton
            onClick={onToggleCollapse}
            size="small"
            sx={{
              color: '#8E8E93',
              flexShrink: 0,
              borderRadius: 2,
              p: 0.75,
              '&:hover': {
                color: '#FAD118',
                backgroundColor: 'rgba(250, 209, 24, 0.08)',
              },
            }}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </IconButton>
        </Tooltip>
      </Box>

      <Divider sx={{ borderColor: '#252528' }} />

      {/* Menu Items */}
      <Box sx={{ flexGrow: 1, px: collapsed ? 1 : 2, py: 3, transition: 'padding 0.25s ease' }}>
        <List component="nav" disablePadding>
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;
            const button = (
              <ListItemButton
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                sx={{
                  borderRadius: 3,
                  mb: 1,
                  py: 1.5,
                  px: collapsed ? 1.5 : 2,
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  backgroundColor: isActive ? 'rgba(250, 209, 24, 0.08)' : 'transparent',
                  border: '1px solid',
                  borderColor: isActive ? 'rgba(250, 209, 24, 0.2)' : 'transparent',
                  color: isActive ? '#FAD118' : '#8E8E93',
                  transition: 'background-color 0.2s, border-color 0.2s, color 0.2s',
                  minWidth: 0,
                  '&:hover': {
                    backgroundColor: isActive ? 'rgba(250, 209, 24, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                    color: isActive ? '#FAD118' : '#FFFFFF',
                    '& .MuiListItemIcon-root': {
                      color: isActive ? '#FAD118' : '#FFFFFF',
                    },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 0,
                    mr: collapsed ? 0 : 1.5,
                    color: isActive ? '#FAD118' : '#8E8E93',
                    transition: 'color 0.2s, margin 0.25s ease',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </ListItemIcon>

                {/* Label fades + shrinks */}
                <Box
                  sx={{
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                    maxWidth: collapsed ? 0 : 200,
                    opacity: collapsed ? 0 : 1,
                    transition: 'max-width 0.25s ease, opacity 0.15s ease',
                  }}
                >
                  <Typography sx={{ fontSize: '0.95rem', fontWeight: isActive ? 700 : 500, color: 'inherit' }}>
                    {item.label}
                  </Typography>
                </Box>
              </ListItemButton>
            );

            return collapsed ? (
              <Tooltip key={item.id} title={item.label} placement="right">
                {button}
              </Tooltip>
            ) : (
              <Box key={item.id}>{button}</Box>
            );
          })}
        </List>
      </Box>

      <Divider sx={{ borderColor: '#252528' }} />

      {/* Admin User Footer */}
      <Box
        sx={{
          px: 2,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexShrink: 0,
        }}
      >
        <Tooltip title={collapsed ? 'Мария Ковалева · Администратор точки' : ''} placement="right" disableHoverListener={!collapsed}>
          <Avatar
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=100&auto=format&fit=crop"
            sx={{ width: 36, height: 36, border: '2px solid #252528', flexShrink: 0 }}
          />
        </Tooltip>

        {/* Footer text fades + shrinks */}
        <Box
          sx={{
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            maxWidth: collapsed ? 0 : 200,
            opacity: collapsed ? 0 : 1,
            transition: 'max-width 0.25s ease, opacity 0.15s ease',
            flexShrink: 0,
          }}
        >
          <Typography variant="body2" sx={{ color: '#FFFFFF', fontWeight: 600 }}>
            Мария Ковалева
          </Typography>
          <Typography variant="caption" sx={{ color: '#8E8E93', display: 'block' }}>
            Администратор точки
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
