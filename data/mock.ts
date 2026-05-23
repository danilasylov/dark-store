// Этот файл больше не используется.
// Все данные теперь загружаются из базы данных через API.
// 
// Для управления товарами используйте админ-панель:
// cd admin-panel && npm run dev
//
// Backend сервер должен быть запущен:
// cd backend && npm start

export type SubCategory = {
  id: string;
  name: string;
  imageUrl: string;
};

export type Category = {
  id: string;
  name: string;
  imageUrl: string;
  color: string;
};

export type CategoryGroup = {
  id: string;
  title: string;
  subCategories: SubCategory[];
};

export type Product = {
  id: string;
  category: string;
  name: string;
  price: number;
  oldPrice?: number;
  weight_g: number;
  description: string;
  image_url: string;
};

// Пустые массивы - данные загружаются из API
export const categoryGroups: CategoryGroup[] = [];
export const products: Product[] = [];