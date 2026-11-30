export type ShippingMethod = "standard" | "express";

export interface Address {
  id: string;
  fullName: string;
  countryCode: string; 
  street: string;
  building?: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
  shipping: ShippingMethod;
  billingSameAsDelivery: boolean;
}

export interface AddressFormValues {
  fullName: string;
  countryCode: string;
  street: string;
  building: string;
  apartment: string;
  city: string;
  state: string;
  postalCode: string;
  phoneLocal: string; 
  setDefault: boolean;
  billingSame: boolean;
}

export interface Suggestion {
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
}
