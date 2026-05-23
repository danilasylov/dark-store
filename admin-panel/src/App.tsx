import React from 'react';
import { 
  ThemeProvider, 
  createTheme, 
  CssBaseline, 
  Box,
  CircularProgress,
  Typography,
  Alert,
  Snackbar
} from '@mui/material';
import Sidebar from './components/Sidebar';
import Products, { type AdminProduct } from './components/Products';
import Orders, { type Order } from './components/Orders';
import ImportExport from './components/ImportExport';
import Settings from './components/Settings';
import { productsApi, ordersApi, categoriesApi, healthCheck, type Category } from './api';

// Custom theme with moody e-commerce quiet luxury palette
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#4F46E5', // Indigo
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#10B981', // Emerald
    },
    background: {
      default: '#F9FAFB', // Off-white
      paper: '#FFFFFF',
    },
    text: {
      primary: '#111827',
      secondary: '#4B5563',
    },
  },
  typography: {
    fontFamily: [
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h4: {
      fontWeight: 800,
    },
    h6: {
      fontWeight: 800,
    },
    subtitle1: {
      fontWeight: 700,
    },
    subtitle2: {
      fontWeight: 700,
    },
    body1: {
      fontSize: '0.95rem',
      lineHeight: 1.6,
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
    },
  },
  components: {
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
        size: 'small',
      },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          textTransform: 'none',
          boxShadow: 'none',
          fontWeight: 700,
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 24,
        },
      },
    },
  },
});

type TabType = 'orders' | 'catalog' | 'import' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = React.useState<TabType>('orders');
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [products, setProducts] = React.useState<AdminProduct[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  // Load data from API
  const loadData = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check backend health
      await healthCheck();
      
      // Load products, categories and orders in parallel
      const [productsData, categoriesData, ordersData] = await Promise.all([
        productsApi.getAll(),
        categoriesApi.getAll(),
        ordersApi.getAll()
      ]);

      // Transform products to AdminProduct format
      const transformedProducts: AdminProduct[] = productsData.map(p => ({
        id: p.id,
        sku: p.sku || '',
        name: p.name,
        category: p.category,
        subcategory: p.subcategory || '',
        price: p.price,
        oldPrice: p.old_price,
        weight_g: p.weight_g || 0,
        quota: p.quota || 0,
        status: (p.status as AdminProduct['status']) || 'active',
        image_url: p.image_url || '',
        description: p.description || ''
      }));
      
      // Transform orders to Order format
      const transformedOrders: Order[] = ordersData.map(o => ({
        id: o.id,
        orderNumber: o.order_number,
        time: o.created_at ? new Date(o.created_at).toLocaleString('ru-RU') : '',
        status: o.status as Order['status'],
        address: o.address || '',
        entrance: o.entrance || '',
        entranceNum: o.entrance_num || '',
        intercomCode: o.intercom_code || '',
        courierComment: o.courier_comment || '',
        phone: o.phone || '',
        items: (o.items || []).map(item => ({
          productId: item.product_id,
          productName: item.product_name,
          quantity: item.quantity,
          price: item.price,
          image_url: item.image_url || ''
        })),
        paymentMethod: o.payment_method || '',
        deliveryFee: o.delivery_fee || 0,
        serviceFee: o.service_fee || 0,
        totalPrice: o.total_price || 0
      }));
      
      setProducts(transformedProducts);
      setCategories(categoriesData);
      setOrders(transformedOrders);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Ошибка загрузки данных';
      setError(errorMessage);
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load data on mount
  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle product changes (sync with API)
  const handleProductsChange: React.Dispatch<React.SetStateAction<AdminProduct[]>> = (newProducts) => {
    setProducts(newProducts);
  };

  // Handle order changes (sync with API)
  const handleOrdersChange: React.Dispatch<React.SetStateAction<Order[]>> = (newOrders) => {
    setOrders(newOrders);
  };

  const renderContent = () => {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <CircularProgress />
        </Box>
      );
    }

    if (error) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', gap: 2 }}>
          <Alert severity="error" sx={{ maxWidth: 500 }}>
            <Typography variant="h6" gutterBottom>Ошибка подключения к серверу</Typography>
            <Typography variant="body2">{error}</Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              Убедитесь, что backend сервер запущен на порту 3001
            </Typography>
          </Alert>
        </Box>
      );
    }

    switch (activeTab) {
      case 'orders':
        return <Orders orders={orders} setOrders={handleOrdersChange} />;
      case 'catalog':
        return <Products products={products} setProducts={handleProductsChange} categories={categories} />;
      case 'import':
        return <ImportExport products={products} setProducts={handleProductsChange} categories={categories} />;
      case 'settings':
        return <Settings />;
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F9FAFB' }}>
        {/* Sidebar Container */}
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed(prev => !prev)} />

        {/* Main Content Area */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            marginLeft: sidebarCollapsed ? '72px' : '280px',
            transition: 'margin-left 0.25s ease',
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {renderContent()}
        </Box>
      </Box>

      {/* Notification Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
}