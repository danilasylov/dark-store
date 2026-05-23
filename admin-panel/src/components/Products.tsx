import React from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  InputAdornment,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Chip,
  Avatar,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid
} from '@mui/material';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Check,
  X,
  AlertCircle,
  Scale
} from 'lucide-react';
import { productsApi, type Category } from '../api';

export type AdminProduct = {
  id: string;
  sku: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  oldPrice?: number;
  weight_g: number;
  quota: number;
  status: 'active' | 'out_of_stock' | 'hidden';
  image_url: string;
  description: string;
};


interface ProductsProps {
  products: AdminProduct[];
  setProducts: React.Dispatch<React.SetStateAction<AdminProduct[]>>;
  categories: Category[];
}

export default function Products({ products, setProducts, categories }: ProductsProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('Все');
  const [editingId, setEditingId] = React.useState<string | null>(null);

  // Inline edit state
  const [editPrice, setEditPrice] = React.useState<string>('');
  const [editQuota, setEditQuota] = React.useState<string>('');

  // Bulk selection state
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = React.useState(false);

  // Add Product Dialog State
  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [newProduct, setNewProduct] = React.useState({
    sku: '',
    name: '',
    category: '',
    subcategory: '',
    price: '',
    oldPrice: '',
    weight_g: '250',
    quota: '10',
    description: '',
    image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop'
  });

  // Category names for the filter dropdown
  const categoryNames = ['Все', ...categories.map((c) => c.name)];

  // Subcategories available for the category currently chosen in the add dialog
  const newProductSubcategories =
    categories.find((c) => c.name === newProduct.category)?.subCategories || [];

  // Filtering products
  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'Все' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Select-all state
  const allFilteredSelected = filteredProducts.length > 0 && filteredProducts.every(p => selectedIds.has(p.id));
  const someFilteredSelected = filteredProducts.some(p => selectedIds.has(p.id)) && !allFilteredSelected;

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredProducts.forEach(p => next.delete(p.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        filteredProducts.forEach(p => next.add(p.id));
        return next;
      });
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    const count = selectedIds.size;
    if (count === 0) return;
    if (!window.confirm(`Удалить ${count} выбранных товаров? Это действие необратимо.`)) return;

    const ids = Array.from(selectedIds);
    try {
      await Promise.all(ids.map(id => productsApi.delete(id)));
      setProducts(prev => prev.filter(p => !selectedIds.has(p.id)));
      exitSelectionMode();
    } catch (error) {
      alert('Ошибка при удалении товаров');
      console.error(error);
    }
  };

  // Start inline editing
  const handleStartEdit = (prod: AdminProduct) => {
    setEditingId(prod.id);
    setEditPrice(prod.price.toString());
    setEditQuota(prod.quota.toString());
  };

  // Save inline edits
  const handleSaveEdit = async (id: string) => {
    const parsedPrice = parseFloat(editPrice);
    const parsedQuota = parseInt(editQuota);

    if (isNaN(parsedPrice) || parsedPrice < 0) {
      alert('Пожалуйста, введите корректную цену.');
      return;
    }
    if (isNaN(parsedQuota) || parsedQuota < 0) {
      alert('Пожалуйста, введите корректный остаток.');
      return;
    }

    const product = products.find(p => p.id === id);
    if (!product) return;

    const newStatus: AdminProduct['status'] = parsedQuota === 0 ? 'out_of_stock' : product.status === 'out_of_stock' ? 'active' : product.status;

    try {
      await productsApi.update(id, {
        price: parsedPrice,
        quota: parsedQuota,
        status: newStatus
      });

      setProducts(prev =>
        prev.map(p =>
          p.id === id ? { ...p, price: parsedPrice, quota: parsedQuota, status: newStatus } : p
        )
      );
      setEditingId(null);
    } catch (error) {
      alert('Ошибка при сохранении изменений');
      console.error(error);
    }
  };

  // Toggle visibility
  const handleToggleVisibility = async (id: string, currentStatus: AdminProduct['status']) => {
    const product = products.find(p => p.id === id);
    if (!product) return;

    const nextStatus: AdminProduct['status'] =
      currentStatus === 'hidden'
        ? (product.quota === 0 ? 'out_of_stock' : 'active')
        : 'hidden';

    try {
      await productsApi.update(id, { status: nextStatus });
      setProducts(prev => prev.map(p => p.id === id ? { ...p, status: nextStatus } : p));
    } catch (error) {
      alert('Ошибка при изменении статуса');
      console.error(error);
    }
  };

  // Delete single product
  const handleDeleteProduct = async (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить этот товар?')) {
      try {
        await productsApi.delete(id);
        setProducts(prev => prev.filter(p => p.id !== id));
        setSelectedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
      } catch (error) {
        alert('Ошибка при удалении товара');
        console.error(error);
      }
    }
  };

  // Create new product
  const handleAddProduct = async () => {
    const priceNum = parseFloat(newProduct.price);
    const oldPriceNum = newProduct.oldPrice ? parseFloat(newProduct.oldPrice) : undefined;
    const weightNum = parseFloat(newProduct.weight_g) || 250;
    const quotaNum = parseInt(newProduct.quota) || 0;

    if (!newProduct.sku || !newProduct.name || isNaN(priceNum)) {
      alert('Пожалуйста, заполните все обязательные поля корректно.');
      return;
    }
    if (!newProduct.category || !newProduct.subcategory) {
      alert('Пожалуйста, выберите категорию и подкатегорию товара.');
      return;
    }

    try {
      const createdProduct = await productsApi.create({
        sku: newProduct.sku,
        name: newProduct.name,
        category: newProduct.category,
        subcategory: newProduct.subcategory,
        price: priceNum,
        old_price: oldPriceNum,
        weight_g: weightNum,
        quota: quotaNum,
        status: quotaNum === 0 ? 'out_of_stock' : 'active',
        image_url: newProduct.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop',
        description: newProduct.description
      });

      const prod: AdminProduct = {
        id: createdProduct.id,
        sku: createdProduct.sku || newProduct.sku,
        name: createdProduct.name,
        category: createdProduct.category,
        subcategory: createdProduct.subcategory || newProduct.subcategory,
        price: createdProduct.price,
        oldPrice: createdProduct.old_price,
        weight_g: createdProduct.weight_g || weightNum,
        quota: createdProduct.quota || quotaNum,
        status: (createdProduct.status as AdminProduct['status']) || (quotaNum === 0 ? 'out_of_stock' : 'active'),
        image_url: createdProduct.image_url || newProduct.image_url,
        description: createdProduct.description || newProduct.description
      };

      setProducts(prev => [prod, ...prev]);
      setIsAddOpen(false);
      setNewProduct({
        sku: '',
        name: '',
        category: '',
        subcategory: '',
        price: '',
        oldPrice: '',
        weight_g: '250',
        quota: '10',
        description: '',
        image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop'
      });
    } catch (error) {
      alert('Ошибка при создании товара');
      console.error(error);
    }
  };

  return (
    <Box sx={{ p: 4, width: '100%' }}>
      {/* Title Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#111827', mb: 1 }}>
            Каталог товаров (Склад Dark Store)
          </Typography>
          <Typography variant="body2" sx={{ color: '#6B7280' }}>
            Управляйте ценами, скидками, весом, лимитами доставки продуктов питания и статусом их отображения на витрине.
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexShrink: 0, ml: 3 }}>
          {selectionMode ? (
            <>
              <Button
                variant="outlined"
                onClick={handleToggleSelectAll}
                sx={{
                  fontWeight: 700,
                  borderRadius: 3,
                  px: 2.5,
                  py: 1.2,
                  textTransform: 'none',
                  boxShadow: 'none',
                  whiteSpace: 'nowrap',
                  color: '#374151',
                  borderColor: '#D1D5DB',
                  '&:hover': { bgcolor: '#F3F4F6', borderColor: '#9CA3AF', boxShadow: 'none' }
                }}
              >
                {allFilteredSelected ? 'Снять все' : 'Выбрать все'}
              </Button>
              <Button
                variant="outlined"
                startIcon={<Trash2 size={16} />}
                onClick={handleBulkDelete}
                disabled={selectedIds.size === 0}
                sx={{
                  color: '#EF4444',
                  borderColor: '#FECACA',
                  fontWeight: 700,
                  borderRadius: 3,
                  px: 2.5,
                  py: 1.2,
                  textTransform: 'none',
                  boxShadow: 'none',
                  whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: '#FEF2F2', borderColor: '#EF4444', boxShadow: 'none' },
                  '&.Mui-disabled': { color: '#FCA5A5', borderColor: '#FEE2E2' },
                }}
              >
                Удалить{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
              </Button>
              <Button
                onClick={exitSelectionMode}
                sx={{
                  fontWeight: 700,
                  borderRadius: 3,
                  px: 2.5,
                  py: 1.2,
                  textTransform: 'none',
                  color: '#6B7280',
                  '&:hover': { bgcolor: '#F3F4F6' }
                }}
              >
                Отмена
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outlined"
                startIcon={<Trash2 size={16} />}
                onClick={() => setSelectionMode(true)}
                sx={{
                  color: '#EF4444',
                  borderColor: '#FECACA',
                  fontWeight: 700,
                  borderRadius: 3,
                  px: 2.5,
                  py: 1.2,
                  textTransform: 'none',
                  boxShadow: 'none',
                  whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: '#FEF2F2', borderColor: '#EF4444', boxShadow: 'none' }
                }}
              >
                Удалить товары
              </Button>
              <Button
                variant="contained"
                startIcon={<Plus size={18} />}
                onClick={() => setIsAddOpen(true)}
                sx={{
                  bgcolor: '#10B981',
                  fontWeight: 700,
                  borderRadius: 3,
                  px: 3,
                  py: 1.2,
                  textTransform: 'none',
                  boxShadow: 'none',
                  whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: '#0D9488', boxShadow: 'none' }
                }}
              >
                Добавить товар
              </Button>
            </>
          )}
        </Box>
      </Box>

      {/* Filter and Search Bar */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <TextField
          placeholder="Поиск по названию или артикулу..."
          variant="outlined"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{
            flexGrow: 1,
            '& .MuiOutlinedInput-root': { borderRadius: 3, backgroundColor: '#FFFFFF' }
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} color="#9CA3AF" />
                </InputAdornment>
              ),
            }
          }}
        />
        <TextField
          select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          sx={{
            width: 220,
            '& .MuiOutlinedInput-root': { borderRadius: 3, backgroundColor: '#FFFFFF' }
          }}
        >
          {categoryNames.map((cat) => (
            <MenuItem key={cat} value={cat}>{cat}</MenuItem>
          ))}
        </TextField>
      </Box>

      {/* Product List Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 4, boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)', border: '1px solid #E5E7EB', overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ backgroundColor: '#F9FAFB' }}>
            <TableRow>
              {selectionMode && (
                <TableCell padding="checkbox" sx={{ pl: 2, width: 48 }}>
                  <Checkbox
                    size="small"
                    checked={allFilteredSelected}
                    indeterminate={someFilteredSelected}
                    onChange={handleToggleSelectAll}
                    disabled={filteredProducts.length === 0}
                  />
                </TableCell>
              )}
              <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Товар</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Артикул</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#374151' }}>Категория</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#374151' }} align="right">Вес</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#374151' }} align="right">Цена</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#374151' }} align="right">Остаток</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#374151' }} align="center">Статус</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#374151' }} align="center">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredProducts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={selectionMode ? 9 : 8} align="center" sx={{ py: 10 }}>
                  <AlertCircle size={48} color="#D1D5DB" style={{ marginBottom: 16 }} />
                  {products.length === 0 ? (
                    <>
                      <Typography variant="h6" sx={{ color: '#374151', fontWeight: 700, mb: 1 }}>
                        Каталог пуст
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#9CA3AF', maxWidth: 380, mx: 'auto', lineHeight: 1.6 }}>
                        Добавьте товары вручную через кнопку «Добавить товар» или загрузите Excel-файл на вкладке «Импорт / Экспорт».
                      </Typography>
                    </>
                  ) : (
                    <>
                      <Typography variant="h6" sx={{ color: '#374151', fontWeight: 700, mb: 1 }}>
                        Товары не найдены
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#9CA3AF' }}>
                        Попробуйте изменить параметры поиска или фильтр категории.
                      </Typography>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts.map((product) => {
                const isEditing = editingId === product.id;
                const isSelected = selectedIds.has(product.id);

                return (
                  <TableRow
                    key={product.id}
                    hover
                    selected={isSelected}
                    sx={{
                      '&.Mui-selected': { bgcolor: '#FFF7ED' },
                      '&.Mui-selected:hover': { bgcolor: '#FEF3C7' },
                    }}
                  >
                    {selectionMode && (
                      <TableCell padding="checkbox" sx={{ pl: 2, width: 48 }}>
                        <Checkbox
                          size="small"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(product.id)}
                        />
                      </TableCell>
                    )}

                    {/* Column 1: Info */}
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar src={product.image_url} variant="rounded" sx={{ width: 44, height: 44, border: '1px solid #E5E7EB' }} />
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#111827' }}>
                            {product.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#6B7280' }} noWrap>
                            {product.description ? product.description.substring(0, 45) + '...' : 'Нет описания'}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>

                    {/* Column 2: SKU */}
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600, color: '#4B5563' }}>
                      {product.sku}
                    </TableCell>

                    {/* Column 3: Category + Subcategory */}
                    <TableCell>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: 'flex-start' }}>
                        <Chip label={product.category} size="small" sx={{ fontWeight: 600, bgcolor: '#F3F4F6', color: '#374151' }} />
                        {product.subcategory ? (
                          <Typography variant="caption" sx={{ color: '#6B7280', fontWeight: 600, pl: 0.5 }}>
                            {product.subcategory}
                          </Typography>
                        ) : (
                          <Typography variant="caption" sx={{ color: '#F59E0B', fontWeight: 600, pl: 0.5 }}>
                            Без подкатегории
                          </Typography>
                        )}
                      </Box>
                    </TableCell>

                    {/* Column 4: Weight */}
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 }}>
                        <Scale size={14} color="#9CA3AF" />
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#4B5563' }}>
                          {product.weight_g} г
                        </Typography>
                      </Box>
                    </TableCell>

                    {/* Column 5: Price */}
                    <TableCell align="right">
                      {isEditing ? (
                        <TextField
                          size="small"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          sx={{ width: 80 }}
                          slotProps={{ htmlInput: { style: { textAlign: 'right', fontWeight: 'bold' } } }}
                        />
                      ) : (
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                          <Typography sx={{ fontWeight: 'bold', color: '#111827' }}>
                            {product.price} ₽
                          </Typography>
                          {product.oldPrice && (
                            <Typography variant="caption" sx={{ color: '#EF4444', textDecoration: 'line-through', fontWeight: 500 }}>
                              {product.oldPrice} ₽
                            </Typography>
                          )}
                        </Box>
                      )}
                    </TableCell>

                    {/* Column 6: Quota */}
                    <TableCell align="right">
                      {isEditing ? (
                        <TextField
                          size="small"
                          value={editQuota}
                          onChange={(e) => setEditQuota(e.target.value)}
                          sx={{ width: 80 }}
                          slotProps={{ htmlInput: { style: { textAlign: 'right' } } }}
                        />
                      ) : (
                        <Typography sx={{ fontWeight: 600, color: product.quota === 0 ? '#EF4444' : '#111827' }}>
                          {product.quota} шт
                        </Typography>
                      )}
                    </TableCell>

                    {/* Column 7: Status */}
                    <TableCell align="center">
                      {product.status === 'active' && (
                        <Chip label="В наличии" size="small" sx={{ bgcolor: '#ECFDF5', color: '#10B981', fontWeight: 700 }} />
                      )}
                      {product.status === 'out_of_stock' && (
                        <Chip label="Нет на складе" size="small" sx={{ bgcolor: '#FEF2F2', color: '#EF4444', fontWeight: 700 }} />
                      )}
                      {product.status === 'hidden' && (
                        <Chip label="Скрыт" size="small" sx={{ bgcolor: '#F3F4F6', color: '#6B7280', fontWeight: 700 }} />
                      )}
                    </TableCell>

                    {/* Column 8: Actions */}
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                        {isEditing ? (
                          <>
                            <IconButton color="success" size="small" onClick={() => handleSaveEdit(product.id)}>
                              <Check size={18} />
                            </IconButton>
                            <IconButton color="error" size="small" onClick={() => setEditingId(null)}>
                              <X size={18} />
                            </IconButton>
                          </>
                        ) : (
                          <>
                            <IconButton color="primary" size="small" onClick={() => handleStartEdit(product)}>
                              <Edit3 size={18} />
                            </IconButton>
                            <IconButton
                              onClick={() => handleToggleVisibility(product.id, product.status)}
                              size="small"
                              sx={{ color: product.status === 'hidden' ? '#9CA3AF' : '#6B7280' }}
                            >
                              {product.status === 'hidden' ? <EyeOff size={18} /> : <Eye size={18} />}
                            </IconButton>
                            <IconButton color="error" size="small" onClick={() => handleDeleteProduct(product.id)}>
                              <Trash2 size={18} />
                            </IconButton>
                          </>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Product Modal Dialog */}
      <Dialog open={isAddOpen} onClose={() => setIsAddOpen(false)} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 4 } } }}>
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>Добавить новый товар</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid size={12}>
                <TextField
                  label="Артикул"
                  fullWidth
                  required
                  placeholder="Например, DS-9021481"
                  value={newProduct.sku}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, sku: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  label="Категория"
                  fullWidth
                  value={newProduct.category}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, category: e.target.value, subcategory: '' }))}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat.id} value={cat.name}>{cat.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  label="Подкатегория"
                  fullWidth
                  disabled={newProductSubcategories.length === 0}
                  helperText={!newProduct.category ? 'Сначала выберите категорию' : undefined}
                  value={newProduct.subcategory}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, subcategory: e.target.value }))}
                >
                  {newProductSubcategories.map((sub) => (
                    <MenuItem key={sub.id} value={sub.name}>{sub.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={12}>
                <TextField
                  label="Название товара"
                  fullWidth
                  required
                  value={newProduct.name}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, name: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Цена (₽)"
                  fullWidth
                  required
                  type="number"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, price: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Старая цена (₽)"
                  fullWidth
                  placeholder="Для скидки"
                  type="number"
                  value={newProduct.oldPrice}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, oldPrice: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Вес товара (г)"
                  fullWidth
                  required
                  type="number"
                  value={newProduct.weight_g}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, weight_g: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Начальный остаток (шт)"
                  fullWidth
                  required
                  type="number"
                  value={newProduct.quota}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, quota: e.target.value }))}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  label="Описание товара"
                  fullWidth
                  multiline
                  rows={2}
                  value={newProduct.description}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, description: e.target.value }))}
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  label="Ссылка на изображение товара (URL)"
                  fullWidth
                  value={newProduct.image_url}
                  onChange={(e) => setNewProduct(prev => ({ ...prev, image_url: e.target.value }))}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={() => setIsAddOpen(false)} sx={{ fontWeight: 700, color: '#6B7280' }}>
            Отмена
          </Button>
          <Button variant="contained" onClick={handleAddProduct} sx={{ bgcolor: '#10B981', '&:hover': { bgcolor: '#0D9488' }, fontWeight: 700, px: 3, borderRadius: 2 }}>
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
