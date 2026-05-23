import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Button,
  Tabs as MuiTabs,
  Tab as MuiTab,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemText,
  Avatar
} from '@mui/material';
import { 
  Clock, 
  MapPin, 
  Phone, 
  MessageSquare, 
  Check, 
  Truck, 
  PackageCheck
} from 'lucide-react';

export type Order = {
  id: string;
  orderNumber: string;
  time: string;
  status: 'new' | 'packing' | 'delivering' | 'completed' | 'cancelled';
  address: string;
  entrance: string;
  entranceNum: string;
  intercomCode: string;
  courierComment: string;
  phone: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    image_url: string;
  }[];
  paymentMethod: string;
  deliveryFee: number;
  serviceFee: number;
  totalPrice: number;
};

// Seed mock orders with dark-store grocery products
export const INITIAL_ORDERS: Order[] = [
  {
    id: '101',
    orderNumber: '№ 4821',
    time: '12 минут назад',
    status: 'new',
    address: 'Горная улица, д. 6',
    entrance: 'этаж 3, кв. 1322',
    entranceNum: '2',
    intercomCode: '45#9',
    courierComment: 'Вход серая дверь между горная 4 и горная 6. Оставьте у двери.',
    phone: '+7 996 256-72-73',
    items: [
      {
        productId: 'rf1',
        productName: 'Салат Оливье классический',
        quantity: 1,
        price: 189,
        image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop'
      },
      {
        productId: 'rf3',
        productName: 'Борщ с говядиной домашний',
        quantity: 2,
        price: 199,
        image_url: 'https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=400&auto=format&fit=crop'
      }
    ],
    paymentMethod: 'Банковская карта',
    deliveryFee: 0,
    serviceFee: 59,
    totalPrice: 447
  },
  {
    id: '102',
    orderNumber: '№ 4819',
    time: '45 минут назад',
    status: 'packing',
    address: 'Невский проспект, д. 24, кв. 12',
    entrance: 'этаж 4',
    entranceNum: '1',
    intercomCode: '12к3456',
    courierComment: 'Лифт не работает, пешком на 4 этаж.',
    phone: '+7 911 349-21-04',
    items: [
      {
        productId: 'rf2',
        productName: 'Салат Цезарь с цыпленком',
        quantity: 3,
        price: 229,
        image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=400&auto=format&fit=crop'
      }
    ],
    paymentMethod: 'СБП',
    deliveryFee: 149,
    serviceFee: 59,
    totalPrice: 895
  },
  {
    id: '103',
    orderNumber: '№ 4805',
    time: '2 часа назад',
    status: 'completed',
    address: 'Лиговский проспект, д. 45, кв. 88',
    entrance: 'этаж 10',
    entranceNum: '3',
    intercomCode: '88',
    courierComment: 'Бесконтактная доставка.',
    phone: '+7 905 889-11-22',
    items: [
      {
        productId: 'rf5',
        productName: 'Сырники из творога со сгущенкой 3шт',
        quantity: 2,
        price: 169,
        image_url: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=400&auto=format&fit=crop'
      }
    ],
    paymentMethod: 'Банковская карта',
    deliveryFee: 0,
    serviceFee: 59,
    totalPrice: 397
  }
];

interface OrdersProps {
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
}

export default function Orders({ orders, setOrders }: OrdersProps) {
  const [activeTab, setActiveTab] = React.useState<number>(0);

  const handleStatusChange = (orderId: string, nextStatus: Order['status']) => {
    setOrders(prev =>
      prev.map(order => 
        order.id === orderId ? { ...order, status: nextStatus } : order
      )
    );
  };

  const filteredOrders = orders.filter(order => {
    if (activeTab === 0) return order.status === 'new';
    if (activeTab === 1) return order.status === 'packing';
    if (activeTab === 2) return order.status === 'delivering';
    if (activeTab === 3) return order.status === 'completed';
    return order.status === 'cancelled';
  });

  return (
    <Box sx={{ p: 4, width: '100%' }}>
      {/* Title Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#111827', mb: 1 }}>
          Управление заказами
        </Typography>
        <Typography variant="body2" sx={{ color: '#6B7280' }}>
          Отслеживайте статус сборки, доставки и координируйте работу курьеров и сборщиков в реальном времени.
        </Typography>
      </Box>

      {/* Tabs */}
      <Paper sx={{ borderRadius: 4, mb: 4, boxShadow: '0 4px 20px rgba(0, 0, 0, 0.02)', border: '1px solid #E5E7EB', overflow: 'hidden' }}>
        <MuiTabs 
          value={activeTab} 
          onChange={(_e, val) => setActiveTab(val)}
          variant="fullWidth"
          textColor="primary"
          indicatorColor="primary"
          sx={{
            '& .MuiTab-root': {
              fontWeight: 700,
              py: 2.2,
              textTransform: 'none',
              fontSize: '0.95rem'
            }
          }}
        >
          <MuiTab label={`Новые (${orders.filter(o => o.status === 'new').length})`} />
          <MuiTab label={`Сборка (${orders.filter(o => o.status === 'packing').length})`} />
          <MuiTab label={`Доставка (${orders.filter(o => o.status === 'delivering').length})`} />
          <MuiTab label={`Выполнены (${orders.filter(o => o.status === 'completed').length})`} />
          <MuiTab label={`Отменены (${orders.filter(o => o.status === 'cancelled').length})`} />
        </MuiTabs>
      </Paper>

      {/* Orders Grid */}
      <Grid container spacing={3}>
        {filteredOrders.length === 0 ? (
          <Grid size={12}>
            <Paper variant="outlined" sx={{ py: 10, textAlign: 'center', borderRadius: 4, borderStyle: 'dashed' }}>
              <Typography variant="h6" sx={{ color: '#6B7280', mb: 1, fontWeight: 700 }}>
                Нет заказов в этой вкладке
              </Typography>
              <Typography variant="body2" sx={{ color: '#9CA3AF' }}>
                Все новые заказы от клиентов моментально появятся здесь.
              </Typography>
            </Paper>
          </Grid>
        ) : (
          filteredOrders.map(order => (
            <Grid key={order.id} size={{ xs: 12, lg: 6 }}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)', border: '1px solid #E5E7EB', height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  {/* Card Header */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        Заказ {order.orderNumber}
                      </Typography>
                      {order.status === 'new' && <Chip label="Поступил" size="small" sx={{ bgcolor: '#EEF2FF', color: '#4F46E5', fontWeight: 700 }} />}
                      {order.status === 'packing' && <Chip label="Собирается" size="small" sx={{ bgcolor: '#FEF3C7', color: '#D97706', fontWeight: 700 }} />}
                      {order.status === 'delivering' && <Chip label="В пути" size="small" sx={{ bgcolor: '#E0F2FE', color: '#0284C7', fontWeight: 700 }} />}
                      {order.status === 'completed' && <Chip label="Доставлен" size="small" sx={{ bgcolor: '#ECFDF5', color: '#10B981', fontWeight: 700 }} />}
                      {order.status === 'cancelled' && <Chip label="Отменен" size="small" sx={{ bgcolor: '#FEF2F2', color: '#EF4444', fontWeight: 700 }} />}
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#6B7280' }}>
                      <Clock size={16} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {order.time}
                      </Typography>
                    </Box>
                  </Box>

                  <Divider sx={{ mb: 2.5 }} />

                  {/* Delivery details */}
                  <Grid container spacing={2} sx={{ mb: 2.5 }}>
                    <Grid size={12} sx={{ display: 'flex', gap: 1.5 }}>
                      <MapPin size={18} color="#6B7280" style={{ flexShrink: 0, marginTop: 2 }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#111827' }}>
                          Адрес доставки
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#4B5563', mt: 0.5 }}>
                          {order.address}, {order.entrance}, под. {order.entranceNum}, код {order.intercomCode}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid size={12} sx={{ display: 'flex', gap: 1.5 }}>
                      <Phone size={18} color="#6B7280" style={{ flexShrink: 0, marginTop: 2 }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#111827' }}>
                          Телефон клиента
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#4B5563', mt: 0.5 }}>
                          {order.phone}
                        </Typography>
                      </Box>
                    </Grid>

                    {order.courierComment && (
                      <Grid size={12} sx={{ display: 'flex', gap: 1.5 }}>
                        <MessageSquare size={18} color="#E5E7EB" style={{ flexShrink: 0, marginTop: 2 }} />
                        <Box sx={{ bgcolor: '#F9FAFB', p: 1.5, borderRadius: 3, border: '1px solid #E5E7EB', width: '100%' }}>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#6B7280' }}>
                            Комментарий курьеру
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#4B5563', mt: 0.5, fontStyle: 'italic' }}>
                            {order.courierComment}
                          </Typography>
                        </Box>
                      </Grid>
                    )}
                  </Grid>

                  <Divider sx={{ mb: 2.5 }} />

                  {/* Items List */}
                  <Typography variant="subtitle2" sx={{ mb: 1.5, color: '#1F2937' }}>
                    Состав заказа
                  </Typography>
                  <List disablePadding sx={{ mb: 3, flexGrow: 1 }}>
                    {order.items.map((item, idx) => (
                      <ListItem key={idx} disableGutters sx={{ py: 1 }}>
                        <Avatar src={item.image_url} variant="rounded" sx={{ width: 36, height: 36, mr: 1.5 }} />
                        <ListItemText 
                          primary={
                            <Typography sx={{ fontWeight: 600, color: '#111827' }}>
                              {item.productName}
                            </Typography>
                          }
                          secondary={
                            <Typography variant="body2" sx={{ color: '#6B7280', mt: 0.2 }}>
                              {item.quantity} шт × {item.price} ₽
                            </Typography>
                          }
                        />
                        <Typography sx={{ fontWeight: 700, color: '#111827' }}>
                          {item.quantity * item.price} ₽
                        </Typography>
                      </ListItem>
                    ))}
                  </List>

                  <Divider sx={{ mb: 2.5 }} />

                  {/* Total calculation */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2" sx={{ color: '#6B7280' }}>Доставка</Typography>
                    <Typography variant="body2" sx={{ color: '#111827', fontWeight: 600 }}>{order.deliveryFee === 0 ? 'Бесплатно' : `${order.deliveryFee} ₽`}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Typography variant="body2" sx={{ color: '#6B7280' }}>Сервисный сбор</Typography>
                    <Typography variant="body2" sx={{ color: '#111827', fontWeight: 600 }}>{order.serviceFee} ₽</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Итого к оплате</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#10B981' }}>
                      {order.totalPrice} ₽
                    </Typography>
                  </Box>

                  {/* Action buttons */}
                  <Box sx={{ display: 'flex', gap: 1.5, mt: 'auto' }}>
                    {order.status === 'new' && (
                      <>
                        <Button 
                          variant="outlined" 
                          color="error" 
                          fullWidth 
                          onClick={() => handleStatusChange(order.id, 'cancelled')}
                        >
                          Отменить
                        </Button>
                        <Button 
                          variant="contained" 
                          color="primary" 
                          fullWidth 
                          startIcon={<Check size={18} />}
                          onClick={() => handleStatusChange(order.id, 'packing')}
                          sx={{ bgcolor: '#4F46E5', '&:hover': { bgcolor: '#4338CA' } }}
                        >
                          Принять в сборку
                        </Button>
                      </>
                    )}
                    {order.status === 'packing' && (
                      <Button 
                        variant="contained" 
                        color="secondary" 
                        fullWidth 
                        startIcon={<Truck size={18} />}
                        onClick={() => handleStatusChange(order.id, 'delivering')}
                        sx={{ bgcolor: '#10B981', '&:hover': { bgcolor: '#0D9488' } }}
                      >
                        Передать курьеру
                      </Button>
                    )}
                    {order.status === 'delivering' && (
                      <Button 
                        variant="contained" 
                        color="success" 
                        fullWidth 
                        startIcon={<PackageCheck size={18} />}
                        onClick={() => handleStatusChange(order.id, 'completed')}
                        sx={{ bgcolor: '#10B981', '&:hover': { bgcolor: '#0D9488' } }}
                      >
                        Заказ доставлен
                      </Button>
                    )}
                    {order.status === 'completed' && (
                      <Chip label="Выполнен" color="success" sx={{ width: '100%', py: 2.2, borderRadius: 3, fontWeight: 700 }} />
                    )}
                    {order.status === 'cancelled' && (
                      <Chip label="Отменен" color="error" sx={{ width: '100%', py: 2.2, borderRadius: 3, fontWeight: 700 }} />
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))
        )}
      </Grid>
    </Box>
  );
}
