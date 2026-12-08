export interface PriceListItem {
  id: number;
  name: string;
  description: string | null;
  practicalBenefit: string | null;
  timeline: string | null;
  category: string;
  unitPrice: string;
  unit: string;
  isActive: boolean;
}

export interface PriceListCategory {
  id: number;
  name: string;
  createdAt: string;
}

export interface PriceListPayload {
  name: string;
  description: string;
  practicalBenefit: string;
  timeline: string;
  category: string;
  unitPrice: number;
  unit: string;
  isActive: boolean;
}
