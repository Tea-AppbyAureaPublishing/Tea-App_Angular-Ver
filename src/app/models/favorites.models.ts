
export type FavoriteType = 'tea' | 'infusion';

export interface FavoriteTarget {
  type: FavoriteType;
  itemId: number;
  name: string;
  description: string | null;
  subtitle: string | null;
}

export interface FavoriteItem extends FavoriteTarget {
  createdAt: string;
}

export interface FavoriteListResponse {
  data: FavoriteItem[];
}
