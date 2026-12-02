export interface PriceListItem {
  id: number;
  name: string;
  description: string | null;
  practicalBenefit: string | null;
  category: string;
  unitPrice: string;
  unit: string;
  isActive: boolean;
}
