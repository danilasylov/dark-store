import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
  Card,
  CardContent,
  Grid,
  Chip
} from '@mui/material';
import { 
  UploadCloud, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertTriangle, 
  Download, 
  Play
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { type AdminProduct } from './Products';
import { productsApi, type Category } from '../api';

interface ImportExportProps {
  products: AdminProduct[];
  setProducts: React.Dispatch<React.SetStateAction<AdminProduct[]>>;
  categories: Category[];
}

interface ValidationLog {
  type: 'error' | 'warning' | 'info';
  message: string;
  row?: number;
}

export default function ImportExport({ products, setProducts, categories }: ImportExportProps) {
  const [dragActive, setDragActive] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [parsedData, setParsedData] = React.useState<any[] | null>(null);
  const [validationLogs, setValidationLogs] = React.useState<ValidationLog[]>([]);
  const [isValid, setIsValid] = React.useState(true);
  const [stats, setStats] = React.useState({ totalRows: 0, validRows: 0 });

  // Handle drag events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Process Excel File on Client
  const processExcelFile = (file: File) => {
    setLoading(true);
    setProgress(15);
    setValidationLogs([]);
    setParsedData(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      setProgress(50);
      try {
        const data = e.target?.result;
        if (!data) throw new Error("Не удалось прочитать файл");

        // Parse workbook using SheetJS (XLSX)
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convert worksheet to JSON (header: 1 returns array of arrays for robust column checks)
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        setProgress(75);

        if (rawRows.length === 0) {
          throw new Error("Файл пуст или содержит неверный формат");
        }

        const headers = rawRows[0] as string[];
        const dataRows = rawRows.slice(1);

        // Required headers mapping validation
        const requiredFields = ['Артикул', 'Название', 'Категория', 'Цена', 'Остаток'];
        const logs: ValidationLog[] = [];
        const missingFields = requiredFields.filter(field => !headers.includes(field));

        if (missingFields.length > 0) {
          logs.push({
            type: 'error',
            message: `Критическая ошибка: В файле отсутствуют необходимые колонки: ${missingFields.join(', ')}. Убедитесь, что названия колонок совпадают ровно с шаблоном.`
          });
          setValidationLogs(logs);
          setIsValid(false);
          setLoading(false);
          return;
        }

        // Find indexes of columns (with optional discount/weight columns)
        const skuIdx = headers.indexOf('Артикул');
        const nameIdx = headers.indexOf('Название');
        const catIdx = headers.indexOf('Категория');
        const subcatIdx = headers.indexOf('Подкатегория');
        const priceIdx = headers.indexOf('Цена');
        const oldPriceIdx = headers.indexOf('Старая цена');
        const weightIdx = headers.indexOf('Вес (г)');
        const quotaIdx = headers.indexOf('Остаток');
        const imageUrlIdx = headers.indexOf('Ссылка на фото');
        const hasSubcatColumn = subcatIdx !== -1;

        const VALID_CATEGORIES = categories.map((c) => c.name);
        const subcategoriesByCategory = new Map<string, string[]>(
          categories.map((c) => [c.name, (c.subCategories || []).map((s) => s.name)])
        );

        const tempProducts: any[] = [];
        let validCount = 0;
        const warnedCategories = new Set<string>();
        const warnedSubcategories = new Set<string>();

        dataRows.forEach((row, index) => {
          const rowNum = index + 2; // Row number 1-indexed including header
          const sku = String(row[skuIdx] || '').trim();
          const name = String(row[nameIdx] || '').trim();
          const category = String(row[catIdx] || '').trim();
          const subcategory = hasSubcatColumn ? String(row[subcatIdx] || '').trim() : '';
          const priceRaw = row[priceIdx];
          const quotaRaw = row[quotaIdx];

          let rowHasError = false;

          // 1. SKU validation
          if (!sku) {
            logs.push({ type: 'error', row: rowNum, message: `Строка ${rowNum}: Отсутствует артикул товара.` });
            rowHasError = true;
          }

          // 2. Name validation
          if (!name) {
            logs.push({ type: 'error', row: rowNum, message: `Строка ${rowNum}: Отсутствует название товара.` });
            rowHasError = true;
          }

          // 3. Category validation — warn once per unknown category value
          if (category && !VALID_CATEGORIES.includes(category) && !warnedCategories.has(category)) {
            warnedCategories.add(category);
            logs.push({
              type: 'warning',
              row: rowNum,
              message: `Строка ${rowNum}: Неизвестная категория «${category}». Товары с этой категорией не будут отображаться в приложении. Допустимые значения: ${VALID_CATEGORIES.join(', ')}.`
            });
          }

          // 3b. Subcategory validation — warn if it doesn't belong to the category
          if (hasSubcatColumn && subcategory && VALID_CATEGORIES.includes(category)) {
            const validSubs = subcategoriesByCategory.get(category) || [];
            const warnKey = `${category}|${subcategory}`;
            if (!validSubs.includes(subcategory) && !warnedSubcategories.has(warnKey)) {
              warnedSubcategories.add(warnKey);
              logs.push({
                type: 'warning',
                row: rowNum,
                message: `Строка ${rowNum}: Подкатегория «${subcategory}» не относится к категории «${category}». Такой товар не покажется при выборе подкатегории в приложении. Допустимые: ${validSubs.join(', ') || '—'}.`
              });
            }
          }

          // 4. Price validation
          const price = parseFloat(priceRaw);
          if (isNaN(price)) {
            logs.push({ type: 'error', row: rowNum, message: `Строка ${rowNum}: Неверный формат цены (${priceRaw}). Должно быть число.` });
            rowHasError = true;
          } else if (price < 0) {
            logs.push({ type: 'error', row: rowNum, message: `Строка ${rowNum}: Отрицательная цена (${price}).` });
            rowHasError = true;
          }

          // 5. Quota (stock) validation
          const quota = parseInt(quotaRaw);
          if (isNaN(quota)) {
            logs.push({ type: 'error', row: rowNum, message: `Строка ${rowNum}: Неверный формат остатка (${quotaRaw}). Должно быть целое число.` });
            rowHasError = true;
          } else if (quota < 0) {
            logs.push({ type: 'error', row: rowNum, message: `Строка ${rowNum}: Отрицательный остаток (${quota}).` });
            rowHasError = true;
          }

          // 6. Optional values
          const oldPrice = oldPriceIdx !== -1 && row[oldPriceIdx] !== undefined ? parseFloat(row[oldPriceIdx]) : undefined;
          const weight_g = weightIdx !== -1 && row[weightIdx] !== undefined ? parseFloat(row[weightIdx]) : 250;
          const image_url = imageUrlIdx !== -1 && row[imageUrlIdx] !== undefined
            ? String(row[imageUrlIdx]).trim()
            : 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop';

          if (!rowHasError) {
            validCount++;
            tempProducts.push({
              sku,
              name,
              category,
              subcategory: hasSubcatColumn ? subcategory : undefined,
              price,
              oldPrice,
              weight_g,
              quota,
              status: quota === 0 ? 'out_of_stock' : 'active',
              image_url,
              description: 'Импортировано из внешнего каталога 1С.'
            });
          }
        });

        if (logs.length === 0) {
          logs.push({ type: 'info', message: "Файл успешно прошел полную валидацию! Никаких ошибок в структуре данных не обнаружено." });
        }

        setStats({ totalRows: dataRows.length, validRows: validCount });
        setParsedData(tempProducts);
        setValidationLogs(logs);
        setIsValid(validCount > 0);
      } catch (err: any) {
        setValidationLogs([{ type: 'error', message: `Ошибка чтения файла: ${err.message}` }]);
        setIsValid(false);
      } finally {
        setProgress(100);
        setTimeout(() => setLoading(false), 300);
      }
    };

    reader.readAsBinaryString(file);
  };

  // Handle drop event
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processExcelFile(e.dataTransfer.files[0]);
    }
  };

  // Handle file select via click
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processExcelFile(e.target.files[0]);
    }
  };

  // Import parsed data — saves to backend DB so Expo app can see the changes
  const handleApplyImport = async () => {
    if (!parsedData || parsedData.length === 0) return;

    setLoading(true);
    setProgress(10);

    const existingBySku = new Map<string, AdminProduct>(products.map(p => [p.sku, p]));
    const resultProducts = [...products];
    let processed = 0;

    try {
      for (let i = 0; i < parsedData.length; i++) {
        const imported = parsedData[i];
        const existing = existingBySku.get(imported.sku);

        if (existing) {
          // Update existing product in backend (subcategory only sent when the
          // Excel file actually has a «Подкатегория» column — otherwise preserved)
          const updated = await productsApi.update(existing.id, {
            subcategory: imported.subcategory,
            price: imported.price,
            old_price: imported.oldPrice,
            weight_g: imported.weight_g,
            quota: imported.quota,
            status: imported.quota === 0 ? 'out_of_stock' : 'active',
          });
          const idx = resultProducts.findIndex(p => p.id === existing.id);
          if (idx !== -1) {
            resultProducts[idx] = {
              ...existing,
              subcategory: updated.subcategory ?? existing.subcategory,
              price: updated.price,
              oldPrice: updated.old_price,
              weight_g: updated.weight_g ?? existing.weight_g,
              quota: updated.quota ?? imported.quota,
              status: (updated.status as AdminProduct['status']) ?? existing.status,
            };
          }
        } else {
          // Create new product in backend
          const created = await productsApi.create({
            sku: imported.sku,
            name: imported.name,
            category: imported.category,
            subcategory: imported.subcategory,
            price: imported.price,
            old_price: imported.oldPrice,
            weight_g: imported.weight_g,
            quota: imported.quota,
            status: imported.quota === 0 ? 'out_of_stock' : 'active',
            image_url: imported.image_url,
            description: 'Импортировано из внешнего каталога 1С.',
          });
          resultProducts.unshift({
            id: created.id,
            sku: created.sku || imported.sku,
            name: created.name,
            category: created.category,
            subcategory: created.subcategory || imported.subcategory || '',
            price: created.price,
            oldPrice: created.old_price,
            weight_g: created.weight_g ?? imported.weight_g,
            quota: created.quota ?? imported.quota,
            status: (created.status as AdminProduct['status']) || (imported.quota === 0 ? 'out_of_stock' : 'active'),
            image_url: created.image_url || imported.image_url,
            description: created.description || 'Импортировано из внешнего каталога 1С.',
          });
        }

        processed++;
        setProgress(Math.round(10 + (processed / parsedData.length) * 90));
      }

      setProducts(resultProducts);
      alert(`Импорт успешно завершен! Сохранено в базе данных: ${processed} товаров`);
      setParsedData(null);
      setValidationLogs([]);
    } catch (err: any) {
      alert(`Ошибка при сохранении в базу данных: ${err.message}. Убедитесь, что backend-сервер запущен.`);
    } finally {
      setProgress(100);
      setTimeout(() => setLoading(false), 300);
    }
  };

  // Template spreadsheet generation and download
  const handleDownloadTemplate = () => {
    // Строка-заголовок
    const header = ['Артикул', 'Название', 'Категория', 'Подкатегория', 'Цена', 'Старая цена', 'Вес (г)', 'Остаток', 'Ссылка на фото'];

    // Примеры товаров с категорией и подкатегорией
    const examples = [
      ['DS-1001', 'Молоко 3.2% пастеризованное 1л', 'Молочный прилавок', 'Молоко и яйца',     89,  '',  1000, 60, ''],
      ['DS-1002', 'Сыр Маасдам нарезка 150г',       'Молочный прилавок', 'Сыры',              199, '',  150,  30, ''],
      ['DS-1003', 'Йогурт клубничный 290г',         'Молочный прилавок', 'Йогурты и десерты', 59,  '',  290,  40, ''],
      ['DS-1004', 'Хлеб Бородинский нарезка 400г',  'Хлеб и выпечка',    'Хлеб',              59,  '',  400,  50, ''],
      ['DS-1005', 'Помидоры черри 250г',            'Овощной прилавок',  'Овощи и зелень',    149, '',  250,  40, ''],
      ['DS-1006', 'Салат Цезарь с курицей 220г',    'Готовая еда',       'Салаты и закуски',  269, 299, 220,  25, ''],
    ];

    // Подсказка со списком допустимых категорий и их подкатегорий
    const hint = [
      [],
      ['ДОПУСТИМЫЕ КАТЕГОРИИ И ПОДКАТЕГОРИИ:'],
      ['Колонка «Категория» — точное название категории.'],
      ['Колонка «Подкатегория» — одно из значений, перечисленных рядом с категорией.'],
      [],
      ...categories.map((c) => [`${c.name}: ${(c.subCategories || []).map((s) => s.name).join(', ')}`]),
    ];

    const templateData = [header, ...examples, ...hint];

    const worksheet = XLSX.utils.aoa_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Шаблон импорта');
    
    // Download workbook as file
    XLSX.writeFile(workbook, 'dark_store_products_template.xlsx');
  };

  // Export current catalog as Excel file
  const handleExportCatalog = () => {
    const exportData = products.map(p => ({
      'Артикул': p.sku,
      'Название': p.name,
      'Категория': p.category,
      'Подкатегория': p.subcategory || '',
      'Цена': p.price,
      'Старая цена': p.oldPrice || '',
      'Вес (г)': p.weight_g,
      'Остаток': p.quota,
      'Ссылка на фото': p.image_url
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Выгрузка 1С');

    XLSX.writeFile(workbook, `dark_store_catalog_export_${Date.now()}.xlsx`);
  };

  return (
    <Box sx={{ p: 4, width: '100%' }}>
      {/* Title Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#111827', mb: 1 }}>
            Импорт и Экспорт каталога
          </Typography>
          <Typography variant="body2" sx={{ color: '#6B7280' }}>
            Синхронизируйте виртуальный склад с 1С. Загружайте и обновляйте цены, скидки, вес и остатки за пару секунд.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<Download size={18} />}
            onClick={handleDownloadTemplate}
            sx={{
              borderColor: '#D1D5DB',
              color: '#374151',
              fontWeight: 700,
              borderRadius: 3,
              px: 3,
              py: 1.2,
              textTransform: 'none',
              '&:hover': {
                borderColor: '#9CA3AF',
                bgcolor: '#F9FAFB',
              }
            }}
          >
            Шаблон XLSX
          </Button>
          <Button
            variant="contained"
            startIcon={<FileSpreadsheet size={18} />}
            onClick={handleExportCatalog}
            sx={{
              bgcolor: '#6366F1',
              fontWeight: 700,
              borderRadius: 3,
              px: 3,
              py: 1.2,
              textTransform: 'none',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#4F46E5',
                boxShadow: 'none',
              }
            }}
          >
            Экспорт каталога
          </Button>
        </Box>
      </Box>

      <Grid container spacing={4}>
        {/* Left Side: Drag & Drop Zone */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ borderRadius: 4, height: '100%', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)', border: '1px solid #E5E7EB' }}>
            <CardContent sx={{ p: 4, display: 'flex', flexDirection: 'column', height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#1F2937', mb: 2 }}>
                Загрузка выгрузки из 1С
              </Typography>

              {/* Drag Zone */}
              <Box
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                sx={{
                  flexGrow: 1,
                  border: '2px dashed',
                  borderColor: dragActive ? '#10B981' : '#D1D5DB',
                  borderRadius: 3,
                  backgroundColor: dragActive ? '#F0FDF4' : '#F9FAFB',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  py: 8,
                  px: 3,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease-in-out',
                  '&:hover': {
                    borderColor: '#10B981',
                    backgroundColor: '#F0FDF4',
                  }
                }}
                onClick={() => document.getElementById('excel-file-input')?.click()}
              >
                <input
                  type="file"
                  id="excel-file-input"
                  accept=".xlsx, .xls, .csv"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <UploadCloud size={48} color={dragActive ? '#10B981' : '#9CA3AF'} style={{ marginBottom: 16 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#374151', mb: 1, textAlign: 'center' }}>
                  Перетащите файл выгрузки или нажмите для выбора
                </Typography>
                <Typography variant="caption" sx={{ color: '#6B7280', textAlign: 'center' }}>
                  Поддерживаются форматы .XLSX, .XLS, .CSV
                </Typography>
              </Box>

              {/* Progress and loading states */}
              {loading && (
                <Box sx={{ width: '100%', mt: 3 }}>
                  <Typography variant="body2" sx={{ color: '#4B5563', mb: 1, display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>Обработка файла на клиенте...</span>
                    <span>{progress}%</span>
                  </Typography>
                  <LinearProgress variant="determinate" value={progress} color="success" sx={{ height: 6, borderRadius: 3 }} />
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right Side: Validation & Statistics Logs */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ borderRadius: 4, height: '100%', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)', border: '1px solid #E5E7EB' }}>
            <CardContent sx={{ p: 4, display: 'flex', flexDirection: 'column', height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#1F2937', mb: 2 }}>
                Результаты проверки и логи валидации
              </Typography>

              <Box sx={{ flexGrow: 1, maxHeight: 300, overflowY: 'auto', mb: 2, border: '1px solid #E5E7EB', borderRadius: 3, p: 2, backgroundColor: '#F9FAFB' }}>
                {validationLogs.length === 0 ? (
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', py: 6 }}>
                    <AlertTriangle size={32} color="#9CA3AF" style={{ marginBottom: 8 }} />
                    <Typography variant="body2" sx={{ color: '#9CA3AF', fontWeight: 600 }}>Логи валидации пусты</Typography>
                    <Typography variant="caption" sx={{ color: '#B9BFC9' }}>Загрузите файл для запуска проверки.</Typography>
                  </Box>
                ) : (
                  validationLogs.map((log, index) => (
                    <Box key={index} sx={{ display: 'flex', gap: 1.5, mb: 1.5 }}>
                      {log.type === 'error' && <AlertTriangle size={18} color="#EF4444" style={{ flexShrink: 0, marginTop: 2 }} />}
                      {log.type === 'warning' && <AlertTriangle size={18} color="#F59E0B" style={{ flexShrink: 0, marginTop: 2 }} />}
                      {log.type === 'info' && <CheckCircle2 size={18} color="#10B981" style={{ flexShrink: 0, marginTop: 2 }} />}
                      <Typography variant="body2" sx={{ 
                        color: log.type === 'error' ? '#EF4444' : log.type === 'warning' ? '#B45309' : '#047857',
                        fontWeight: log.type === 'error' ? 700 : 500
                      }}>
                        {log.message}
                      </Typography>
                    </Box>
                  ))
                )}
              </Box>

              {parsedData && (
                <Box>
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid size={6}>
                      <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 3 }}>
                        <Typography variant="caption" sx={{ color: '#6B7280', fontWeight: 600 }}>Всего строк</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: '#111827', mt: 0.5 }}>{stats.totalRows}</Typography>
                      </Paper>
                    </Grid>
                    <Grid size={6}>
                      <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 3, borderColor: isValid ? '#A7F3D0' : '#FECACA' }}>
                        <Typography variant="caption" sx={{ color: '#6B7280', fontWeight: 600 }}>Успешных к импорту</Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: isValid ? '#10B981' : '#EF4444', mt: 0.5 }}>{stats.validRows}</Typography>
                      </Paper>
                    </Grid>
                  </Grid>

                  <Button
                    variant="contained"
                    fullWidth
                    disabled={!isValid || stats.validRows === 0}
                    startIcon={<Play size={18} />}
                    onClick={handleApplyImport}
                    sx={{
                      bgcolor: '#10B981',
                      fontWeight: 700,
                      borderRadius: 3,
                      py: 1.5,
                      textTransform: 'none',
                      '&:hover': {
                        bgcolor: '#0D9488',
                      }
                    }}
                  >
                    Применить импорт ({stats.validRows} товаров)
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Preview Section */}
      {parsedData && parsedData.length > 0 && (
        <Box sx={{ mt: 5 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#1F2937', mb: 2 }}>
            Предпросмотр данных (первые 5 строк)
          </Typography>
          <TableContainer component={Paper} sx={{ borderRadius: 4, border: '1px solid #E5E7EB', boxShadow: 'none', overflow: 'hidden' }}>
            <Table>
              <TableHead sx={{ backgroundColor: '#F9FAFB' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Артикул</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Название</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Категория</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Подкатегория</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Вес</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Цена</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Остаток</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Действие</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {parsedData.slice(0, 5).map((row, index) => (
                  <TableRow key={index}>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{row.sku}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                    <TableCell>
                      <Chip label={row.category} size="small" sx={{ fontWeight: 600 }} />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: row.subcategory ? '#374151' : '#9CA3AF' }}>
                      {row.subcategory || '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{row.weight_g} г</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>{row.price} ₽</TableCell>
                    <TableCell align="right">{row.quota} шт</TableCell>
                    <TableCell align="center">
                      <Chip 
                        label={products.some(p => p.sku === row.sku) ? "Будет обновлен" : "Будет создан"} 
                        size="small" 
                        sx={{ 
                          bgcolor: products.some(p => p.sku === row.sku) ? '#EFF6FF' : '#ECFDF5', 
                          color: products.some(p => p.sku === row.sku) ? '#2563EB' : '#10B981', 
                          fontWeight: 700 
                        }} 
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}
    </Box>
  );
}
