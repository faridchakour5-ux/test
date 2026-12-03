import { ImageSourcePropType } from 'react-native';
import { ProductKind } from '../domain/catalog';

// Photos des catégories. ⚠️ PROVISOIRES (illustrations de scripts/make-photos.cjs): remplacer par de vraies photos
// des produits, même nom de fichier, format paysage 4:3 en JPEG (environ 1200 × 900, moins de 300 Ko).
export const CATEGORY_PHOTOS: Record<ProductKind, ImageSourcePropType> = {
  oil: require('../../assets/photos/oil.jpg'),
  amlou: require('../../assets/photos/amlou.jpg'),
  honey: require('../../assets/photos/honey.jpg'),
};
// Photo propre à un produit (facultatif), par identifiant du catalogue. Exemple:
//   'rif-intense': require('../../assets/photos/rif-intense.jpg'),
export const PRODUCT_PHOTOS: Partial<Record<string, ImageSourcePropType>> = {};

export const photoFor = (productId: string, kind: ProductKind): ImageSourcePropType => PRODUCT_PHOTOS[productId] ?? CATEGORY_PHOTOS[kind];
