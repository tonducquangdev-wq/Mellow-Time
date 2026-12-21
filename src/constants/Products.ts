import type { Product } from "@/types/Products";

// Dữ liệu TĨNH: chưa gọi API trong Bài 2.
export const products: Product[] = [
  {
    id: 1,
    title: "Essence Mascara",
    price: 9.99,
    category: "beauty",
    rating: 4.9,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp",
  },
  {
    id: 2,
    title: "Eyeshadow Palette",
    price: 19.99,
    category: "beauty",
    rating: 4.5,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/thumbnail.webp",
  },
  {
    id: 3,
    title: "Powder Canister",
    price: 14.99,
    category: "beauty",
    rating: 4.6,
    thumbnail:
      "https://cdn.dummyjson.com/product-images/beauty/powder-canister/thumbnail.webp",
  },
];
