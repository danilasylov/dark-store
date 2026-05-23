const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const dbPath = path.join(__dirname, 'darkstore.db');
const db = new Database(dbPath);

// Тестовые товары для каждой категории
const products = [
  // Готовая еда — салаты и закуски
  {
    sku: 'DS-10824901',
    name: 'Салат Оливье классический',
    category: 'Готовая еда',
    price: 189,
    old_price: 219,
    weight_g: 250,
    quota: 40,
    description: 'Традиционный салат с вареной колбасой, картофелем, зеленым горошком, свежими огурцами и нежным майонезом.',
    image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-94025184',
    name: 'Салат Цезарь с цыпленком',
    category: 'Готовая еда',
    price: 229,
    weight_g: 200,
    quota: 35,
    description: 'Хрустящий салат Романо, нежное филе гриль, сыр пармезан, пшеничные гренки и соус Цезарь.',
    image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=400&auto=format&fit=crop'
  },
  // Готовая еда — основные блюда
  {
    sku: 'DS-88349210',
    name: 'Борщ с говядиной домашний',
    category: 'Готовая еда',
    price: 199,
    old_price: 239,
    weight_g: 350,
    quota: 15,
    description: 'Наваристый домашний суп из молодой свеклы, моркови, капусты и кусочков нежной отварной говядины.',
    image_url: 'https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-44109284',
    name: 'Котлета по-киевски с пюре',
    category: 'Готовая еда',
    price: 249,
    weight_g: 300,
    quota: 20,
    description: 'Золотистая куриная котлета с начинкой из ароматного сливочного масла и нежного картофельного пюре на гарнир.',
    image_url: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?q=80&w=400&auto=format&fit=crop'
  },
  // Готовая еда — завтраки
  {
    sku: 'DS-22839401',
    name: 'Сырники из творога со сгущенкой 3шт',
    category: 'Готовая еда',
    price: 169,
    weight_g: 150,
    quota: 50,
    description: 'Нежные воздушные сырники, обжаренные до золотистой корочки, из натурального фермерского творога со сладкой сгущенкой.',
    image_url: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-11204938',
    name: 'Овсяная каша на молоке с ягодами',
    category: 'Готовая еда',
    price: 129,
    weight_g: 250,
    quota: 18,
    description: 'Ароматная овсяная каша на цельном молоке с сочной черникой, клубникой и голубикой.',
    image_url: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?q=80&w=400&auto=format&fit=crop'
  },
  // Вода и напитки — кофейня
  {
    sku: 'DS-33012847',
    name: 'Капучино классический',
    category: 'Вода и напитки',
    price: 149,
    weight_g: 250,
    quota: 100,
    description: 'Ароматный эспрессо с нежной молочной пенкой. Идеальное начало дня.',
    image_url: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-33012848',
    name: 'Латте ванильный',
    category: 'Вода и напитки',
    price: 179,
    weight_g: 350,
    quota: 80,
    description: 'Мягкий кофейный напиток с ванильным сиропом и большим количеством молока.',
    image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?q=80&w=400&auto=format&fit=crop'
  },
  // Молочный прилавок — молоко и яйца
  {
    sku: 'DS-44012345',
    name: 'Молоко фермерское 3.2%',
    category: 'Молочный прилавок',
    price: 89,
    weight_g: 1000,
    quota: 60,
    description: 'Натуральное фермерское молоко с высоким содержанием жира.',
    image_url: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-44012346',
    name: 'Яйца куриные С1 10шт',
    category: 'Молочный прилавок',
    price: 119,
    weight_g: 600,
    quota: 45,
    description: 'Свежие куриные яйца первой категории от фермерских кур.',
    image_url: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?q=80&w=400&auto=format&fit=crop'
  },
  // Молочный прилавок — сыры
  {
    sku: 'DS-55012345',
    name: 'Сыр Маасдам нарезка 150г',
    category: 'Молочный прилавок',
    price: 199,
    weight_g: 150,
    quota: 30,
    description: 'Нежный полутвердый сыр с ореховым вкусом и крупными дырочками.',
    image_url: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-55012346',
    name: 'Моцарелла шарик 125г',
    category: 'Молочный прилавок',
    price: 159,
    weight_g: 125,
    quota: 25,
    description: 'Мягкий итальянский сыр в рассоле, идеален для салатов и пиццы.',
    image_url: 'https://images.unsplash.com/photo-1559561853-08451507cbe7?q=80&w=400&auto=format&fit=crop'
  },
  // Овощной прилавок — овощи и зелень
  {
    sku: 'DS-66012345',
    name: 'Помидоры черри 250г',
    category: 'Овощной прилавок',
    price: 149,
    weight_g: 250,
    quota: 40,
    description: 'Сладкие миниатюрные томаты, выращенные в теплице.',
    image_url: 'https://images.unsplash.com/photo-1546470427-227a1e3b0b6e?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-66012346',
    name: 'Огурцы свежие 500г',
    category: 'Овощной прилавок',
    price: 79,
    weight_g: 500,
    quota: 55,
    description: 'Хрустящие свежие огурцы, идеальны для салатов.',
    image_url: 'https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?q=80&w=400&auto=format&fit=crop'
  },
  // Сладкое и снеки — чипсы и снеки
  {
    sku: 'DS-77012345',
    name: 'Чипсы Lays Классические 150г',
    category: 'Сладкое и снеки',
    price: 129,
    weight_g: 150,
    quota: 70,
    description: 'Хрустящие картофельные чипсы с солью.',
    image_url: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-77012346',
    name: 'Орехи микс жареные 200г',
    category: 'Сладкое и снеки',
    price: 249,
    weight_g: 200,
    quota: 35,
    description: 'Смесь жареных орехов: миндаль, кешью, фундук.',
    image_url: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?q=80&w=400&auto=format&fit=crop'
  },
  // Хлеб и выпечка — хлеб
  {
    sku: 'DS-88012345',
    name: 'Хлеб Бородинский нарезка',
    category: 'Хлеб и выпечка',
    price: 59,
    weight_g: 400,
    quota: 50,
    description: 'Традиционный ржаной хлеб с кориандром.',
    image_url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=400&auto=format&fit=crop'
  },
  {
    sku: 'DS-88012346',
    name: 'Багет французский',
    category: 'Хлеб и выпечка',
    price: 79,
    weight_g: 250,
    quota: 30,
    description: 'Хрустящий багет с мягким мякишем.',
    image_url: 'https://images.unsplash.com/photo-1549931319-a545dcf3bc73?q=80&w=400&auto=format&fit=crop'
  }
];

console.log('=== Добавление тестовых товаров ===\n');

const insertProduct = db.prepare(`
  INSERT INTO products (id, sku, category, name, price, old_price, weight_g, description, image_url, quota, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

let addedCount = 0;

for (const p of products) {
  const id = uuidv4();
  const status = p.quota > 0 ? 'active' : 'out_of_stock';
  
  insertProduct.run(
    id,
    p.sku,
    p.category,
    p.name,
    p.price,
    p.old_price || null,
    p.weight_g,
    p.description,
    p.image_url,
    p.quota,
    status
  );
  
  console.log(`✓ Добавлен: ${p.name} (${p.category}) - ${p.price}₽`);
  addedCount++;
}

console.log(`\nГотово! Добавлено товаров: ${addedCount}`);

// Выводим статистику по категориям
const stats = db.prepare(`
  SELECT category, COUNT(*) as count, SUM(quota) as total_stock
  FROM products
  GROUP BY category
`).all();

console.log('\n=== Статистика по категориям ===');
stats.forEach(s => {
  console.log(`  ${s.category}: ${s.count} товаров, остаток: ${s.total_stock} шт`);
});

db.close();