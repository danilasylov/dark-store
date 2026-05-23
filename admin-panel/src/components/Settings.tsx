import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  FormControlLabel,
  Switch,
  Divider,
  Alert
} from '@mui/material';
import { 
  Store, 
  Truck, 
  Save 
} from 'lucide-react';

export default function Settings() {
  const [storeSettings, setStoreSettings] = React.useState({
    name: 'Санкт-Петербург, Центральный Даркстор',
    address: 'Невский проспект, д. 28',
    phone: '+7 812 555-01-99',
    workingHours: '09:00 - 23:00',
    deliveryFee: '149',
    serviceFee: '59',
    freeDeliveryThreshold: '2000',
    autoAcceptOrders: true,
    allowPickup: true,
  });

  const [savedAlert, setSavedAlert] = React.useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedAlert(true);
    setTimeout(() => setSavedAlert(false), 3000);
  };

  return (
    <Box sx={{ p: 4, width: '100%' }}>
      {/* Title Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#111827', mb: 1 }}>
          Настройки точки
        </Typography>
        <Typography variant="body2" sx={{ color: '#6B7280' }}>
          Управляйте условиями доставки, временем работы и параметрами сервисных сборов даркстора.
        </Typography>
      </Box>

      {savedAlert && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: 3, fontWeight: 700 }}>
          Настройки успешно сохранены и применены в мобильном приложении клиентов!
        </Alert>
      )}

      <form onSubmit={handleSave}>
        <Grid container spacing={4}>
          {/* Card 1: Core store details */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card sx={{ borderRadius: 4, boxShadow: '0 4px 20px rgba(0, 0, 0, 0.02)', border: '1px solid #E5E7EB', height: '100%' }}>
              <CardContent sx={{ p: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                  <Store size={22} color="#4F46E5" />
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#1F2937' }}>
                    Информация о точке
                  </Typography>
                </Box>

                <Grid container spacing={3}>
                  <Grid size={12}>
                    <TextField
                      label="Название точки"
                      fullWidth
                      value={storeSettings.name}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={12}>
                    <TextField
                      label="Физический адрес склада"
                      fullWidth
                      value={storeSettings.address}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Телефон поддержки"
                      fullWidth
                      value={storeSettings.phone}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Часы работы"
                      fullWidth
                      value={storeSettings.workingHours}
                      placeholder="Например, 09:00 - 23:00"
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, workingHours: e.target.value }))}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Card 2: Delivery Fees and options */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card sx={{ borderRadius: 4, boxShadow: '0 4px 20px rgba(0, 0, 0, 0.02)', border: '1px solid #E5E7EB', height: '100%' }}>
              <CardContent sx={{ p: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                  <Truck size={22} color="#10B981" />
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#1F2937' }}>
                    Условия доставки и сборы
                  </Typography>
                </Box>

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Стоимость доставки (₽)"
                      fullWidth
                      type="number"
                      value={storeSettings.deliveryFee}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, deliveryFee: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Сервисный сбор (₽)"
                      fullWidth
                      type="number"
                      value={storeSettings.serviceFee}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, serviceFee: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={12}>
                    <TextField
                      label="Порог бесплатной доставки (₽)"
                      fullWidth
                      type="number"
                      value={storeSettings.freeDeliveryThreshold}
                      onChange={(e) => setStoreSettings(prev => ({ ...prev, freeDeliveryThreshold: e.target.value }))}
                    />
                  </Grid>

                  <Grid size={12}>
                    <Divider sx={{ my: 1 }} />
                  </Grid>

                  <Grid size={12}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={storeSettings.autoAcceptOrders}
                          onChange={(e) => setStoreSettings(prev => ({ ...prev, autoAcceptOrders: e.target.checked }))}
                          color="success"
                        />
                      }
                      label={
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1F2937' }}>Автоматический прием заказов</Typography>
                          <Typography variant="caption" sx={{ color: '#6B7280' }}>Заказы будут сразу переходить в статус "В сборке"</Typography>
                        </Box>
                      }
                    />
                  </Grid>

                  <Grid size={12}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={storeSettings.allowPickup}
                          onChange={(e) => setStoreSettings(prev => ({ ...prev, allowPickup: e.target.checked }))}
                          color="success"
                        />
                      }
                      label={
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1F2937' }}>Разрешить самовывоз</Typography>
                          <Typography variant="caption" sx={{ color: '#6B7280' }}>Клиенты смогут забрать заказ лично со склада со скидкой 10%</Typography>
                        </Box>
                      }
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Save button row */}
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            type="submit"
            variant="contained"
            startIcon={<Save size={18} />}
            sx={{
              bgcolor: '#10B981',
              fontWeight: 700,
              borderRadius: 3,
              px: 4,
              py: 1.5,
              textTransform: 'none',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#0D9488',
                boxShadow: 'none',
              }
            }}
          >
            Сохранить настройки
          </Button>
        </Box>
      </form>
    </Box>
  );
}
