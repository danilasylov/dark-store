const Database = require('better-sqlite3');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const dbPath = path.join(__dirname, 'darkstore.db');
const db = new Database(dbPath);

// Заглушка для картинок подкатегорий — реальные картинки задаются через админ-панель
const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop';

// Полная структура каталога: категории и их подкатегории
const catalog = [
  {
    name: 'Готовая еда',
    color: '#F59E0B',
    subCategories: ['Вся готовая еда', 'Салаты и закуски', 'Основные блюда', 'Завтраки', 'Пицца, сэндвичи, роллы'],
  },
  {
    name: 'Молочный прилавок',
    color: '#3B82F6',
    subCategories: ['Молоко и яйца', 'Сыры', 'Йогурты и десерты', 'Кефир и творог', 'Молочное для детей', 'Без молока'],
  },
  {
    name: 'Овощной прилавок',
    color: '#22C55E',
    subCategories: ['Овощи и зелень', 'Сухофрукты и орехи'],
  },
  {
    name: 'Сладкое и снеки',
    color: '#EC4899',
    subCategories: ['Чипсы и снеки', 'Конфеты и шоколад', 'Печенье и вафли', 'Торты и пирожные', 'Мармелад и зефир', 'Леденцы и жвачка', 'Варенье и сиропы'],
  },
  {
    name: 'Мясо, рыба, птица',
    color: '#EF4444',
    subCategories: ['Мясо и птица', 'Колбаса и сосиски', 'Закуски и паштеты', 'Рыба и морепродукты'],
  },
  {
    name: 'Заморозка',
    color: '#06B6D4',
    subCategories: ['Мороженое', 'Полуфабрикаты', 'Пельмени и вареники', 'Овощи и фрукты', 'Мясо, птица, рыба'],
  },
  {
    name: 'Вода и напитки',
    color: '#0EA5E9',
    subCategories: ['Вода', 'Газировки', 'Соки и морсы', 'Холодный чай и кофе', 'Энергетики и не только'],
  },
  {
    name: 'Хлеб и выпечка',
    color: '#D97706',
    subCategories: ['Хлеб', 'Выпечка и тесто', 'Хлебцы и сушки'],
  },
  {
    name: 'Бакалея',
    color: '#A16207',
    subCategories: ['Макароны и крупы', 'Сухие завтраки', 'Кофе и какао', 'Чай', 'Соусы, масло и специи', 'Консервы и соленья'],
  },
  {
    name: 'Для детей',
    color: '#F472B6',
    subCategories: ['Питание', 'Гигиена и уход', 'Игрушки'],
  },
  {
    name: 'Красота и гигиена',
    color: '#A855F7',
    subCategories: ['Гигиена', 'Бумага и салфетки', 'Для волос', 'Для тела', 'Косметика и уход'],
  },
  {
    name: 'Стирка и уборка',
    color: '#14B8A6',
    subCategories: ['Стирка', 'Мытьё посуды', 'Чистящие средства', 'Инвентарь для уборки', 'Уход за одеждой'],
  },
  {
    name: 'Для животных',
    color: '#8B5CF6',
    subCategories: ['Для кошек', 'Для собак'],
  },
  {
    name: 'Дом, дача и авто',
    color: '#6B7280',
    subCategories: ['Сад и отдых', 'Для готовки и хранения', 'Аптечка', 'Полезные мелочи'],
  },
];

// Перенос товаров со старых категорий на новые верхнеуровневые категории,
// чтобы уже добавленные товары не потерялись после пересборки каталога
const productCategoryMap = {
  'Салаты и закуски': 'Готовая еда',
  'Основные блюда': 'Готовая еда',
  'Завтраки': 'Готовая еда',
  'Кофейня': 'Вода и напитки',
  'Молоко, яйца': 'Молочный прилавок',
  'Сыры': 'Молочный прилавок',
  'Овощи и зелень': 'Овощной прилавок',
  'Чипсы, снеки': 'Сладкое и снеки',
  'Хлеб': 'Хлеб и выпечка',
};

console.log('Пересборка каталога категорий...\n');

const insertCategory = db.prepare('INSERT INTO categories (id, name, image_url, color) VALUES (?, ?, ?, ?)');
const insertSubcategory = db.prepare('INSERT INTO subcategories (id, category_id, name, image_url) VALUES (?, ?, ?, ?)');
const updateProductCategory = db.prepare('UPDATE products SET category = ? WHERE category = ?');

const rebuild = db.transaction(() => {
  // Удаляем старую (неверную) структуру категорий
  db.prepare('DELETE FROM subcategories').run();
  db.prepare('DELETE FROM categories').run();

  // Создаём категории и подкатегории в нужном порядке
  for (const cat of catalog) {
    const categoryId = uuidv4();
    insertCategory.run(categoryId, cat.name, PLACEHOLDER_IMAGE, cat.color);
    console.log(`✓ Категория: ${cat.name}`);

    for (const subName of cat.subCategories) {
      insertSubcategory.run(uuidv4(), categoryId, subName, PLACEHOLDER_IMAGE);
      console.log(`    └ ${subName}`);
    }
  }

  // Переносим существующие товары на новые категории
  for (const [oldCat, newCat] of Object.entries(productCategoryMap)) {
    const info = updateProductCategory.run(newCat, oldCat);
    if (info.changes > 0) {
      console.log(`↻ Товары перенесены: "${oldCat}" → "${newCat}" (${info.changes} шт)`);
    }
  }
});

rebuild();

console.log('\nГотово! Каталог пересобран.');
console.log(`Категорий: ${catalog.length}, подкатегорий: ${catalog.reduce((n, c) => n + c.subCategories.length, 0)}`);

db.close();
