const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'darkstore.db');
const db = new Database(dbPath);

console.log('=== Проверка товаров в базе данных ===\n');

// Получаем все товары
const products = db.prepare('SELECT id, name, category, status, quota FROM products').all();

if (products.length === 0) {
  console.log('❌ В базе данных нет товаров!');
  console.log('Добавьте товары через панель администратора.');
} else {
  console.log(`Найдено товаров: ${products.length}\n`);
  
  let activeCount = 0;
  let outOfStockCount = 0;
  let hiddenCount = 0;
  
  console.log('Список товаров:');
  console.log('-'.repeat(80));
  
  for (const p of products) {
    let statusIcon = '✓';
    if (p.status === 'out_of_stock') statusIcon = '⚠';
    if (p.status === 'hidden') statusIcon = '✗';
    
    console.log(`${statusIcon} ${p.name}`);
    console.log(`  Категория: ${p.category} | Статус: ${p.status} | Остаток: ${p.quota} шт`);
    
    if (p.status === 'active') activeCount++;
    if (p.status === 'out_of_stock') outOfStockCount++;
    if (p.status === 'hidden') hiddenCount++;
  }
  
  console.log('-'.repeat(80));
  console.log(`\nСтатистика:`);
  console.log(`  ✓ Активные (active): ${activeCount}`);
  console.log(`  ⚠ Нет на складе (out_of_stock): ${outOfStockCount}`);
  console.log(`  ✗ Скрытые (hidden): ${hiddenCount}`);
  
  // Обновляем статус для товаров с quota > 0
  const updateResult = db.prepare(`
    UPDATE products 
    SET status = 'active' 
    WHERE quota > 0 AND status != 'active'
  `).run();
  
  if (updateResult.changes > 0) {
    console.log(`\n✓ Обновлено статусов: ${updateResult.changes} товаров теперь активны`);
  }
}

// Проверяем категории
console.log('\n=== Категории в базе данных ===\n');
const categories = db.prepare('SELECT id, name FROM categories').all();
console.log(`Категорий: ${categories.length}`);
categories.forEach(c => console.log(`  • ${c.name}`));

// Проверяем подкатегории
console.log('\n=== Подкатегории в базе данных ===\n');
const subcategories = db.prepare(`
  SELECT s.name as sub_name, c.name as cat_name 
  FROM subcategories s 
  JOIN categories c ON s.category_id = c.id
`).all();
console.log(`Подкатегорий: ${subcategories.length}`);
subcategories.forEach(s => console.log(`  ${s.cat_name} → ${s.sub_name}`));

db.close();