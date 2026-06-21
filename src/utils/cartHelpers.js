export const emptyCart = () => ({ items: [], subtotal: 0 });

export const bookFromCartItem = (item) => ({
  id: item.bookId,
  title: item.title,
  author: item.author,
  price: item.unitPrice ?? item.book?.price ?? 0,
  stock: item.stock ?? item.book?.stock ?? 0,
  coverUrl: item.coverUrl ?? item.book?.coverUrl ?? null,
  category: item.category ?? item.book?.category ?? null,
  ratingAvg: item.ratingAvg ?? item.book?.ratingAvg ?? null,
});

export const normalizeCartItem = (item) => ({
  bookId: item.bookId ?? item.book?.id,
  title: item.title ?? item.book?.title ?? '',
  author: item.author ?? item.book?.author ?? '',
  coverUrl: item.coverUrl ?? item.book?.coverUrl ?? null,
  unitPrice: item.unitPrice ?? item.book?.price ?? 0,
  quantity: item.quantity ?? 0,
  lineTotal: item.lineTotal ?? (item.unitPrice ?? item.book?.price ?? 0) * (item.quantity ?? 0),
  active: item.active ?? item.book?.active ?? true,
  book: bookFromCartItem(item),
});

export const recalculateGuestCartFromItems = (items) => {
  const normalizedItems = items.map(normalizeCartItem);
  const subtotal = normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items: normalizedItems, subtotal };
};

export const normalizeCartResponse = (data) => {
  if (!data) {
    return emptyCart();
  }

  const items = (data.items || []).map(normalizeCartItem);
  const subtotal = data.subtotal ?? items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items, subtotal };
};

export const getGuestCartItemsForLogin = () => {
  const guestCartData = localStorage.getItem('guestCart');
  if (!guestCartData) {
    return null;
  }

  try {
    const parsed = JSON.parse(guestCartData);
    if (!parsed.items?.length) {
      return null;
    }

    return parsed.items.map((item) => ({
      bookId: item.bookId ?? item.book?.id,
      quantity: item.quantity,
    }));
  } catch {
    localStorage.removeItem('guestCart');
    return null;
  }
};

export const mapBookResponse = (book) => ({
  id: book.id,
  title: book.title,
  author: book.author,
  price: book.price,
  originalPrice: book.originalPrice ?? null,
  stock: book.stock,
  soldCount: book.soldCount ?? 0,
  category: book.category?.name ?? book.category,
  categoryId: book.category?.id ?? book.categoryId ?? null,
  ratingAvg: book.ratingAvg != null ? Number(book.ratingAvg) : null,
  coverUrl: book.coverUrl,
  description: book.description,
  isbn: book.isbn ?? null,
  publisher: book.publisher ?? null,
  publishedYear: book.publishedYear ?? null,
  pageCount: book.pageCount ?? null,
  language: book.language ?? null,
  active: book.active ?? true,
});

export const discountPercent = (price, originalPrice) => {
  if (originalPrice == null || originalPrice <= price) return null;
  return Math.round((1 - price / originalPrice) * 100);
};
