import type { Address, ShippingMethod, Suggestion } from "./types";

export const COUNTRIES = [
  { code: "AZ", name: "Azerbaijan", dial: "+994" },
  { code: "TR", name: "Türkiye", dial: "+90" },
  { code: "DE", name: "Germany", dial: "+49" },
] as const;

export const getCountry = (code: string) => COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];

export const SHIPPING_LABEL: Record<ShippingMethod, string> = {
  standard: "Standard Shipping (3–7 business days)",
  express: "Express Shipping (1–3 business days)",
};

export const INITIAL_ADDRESSES: Address[] = [
  { id: "a1", fullName: "John Doe", countryCode: "AZ", street: "Nizami Street 12", apartment: "Apt. 4", city: "Baku", state: "Baku", postalCode: "AZ1000", phone: "+994 50 123 45 67", shipping: "standard", billingSameAsDelivery: true },
  { id: "a2", fullName: "Leyla Abbasova", countryCode: "AZ", street: "28 May Street, Building 15", apartment: "Apt. 8", city: "Baku", state: "Baku", postalCode: "AZ1000", phone: "+994 50 923 65 43", shipping: "express", billingSameAsDelivery: false },
  { id: "a3", fullName: "Rashid Aliyev", countryCode: "AZ", street: "Sahil District, Neftchilar Ave. 45", city: "Baku", state: "Baku", postalCode: "AZ1000", phone: "+994 70 555 12 34", shipping: "standard", billingSameAsDelivery: true },
];

export const DEFAULT_ID = "a1";

export const SUGGESTIONS: Suggestion[] = [
  { label: "Maslak Mahallesi, Sarıyer, İstanbul", street: "Maslak Mahallesi", city: "İstanbul", state: "Sarıyer", postalCode: "34485", countryCode: "TR" },
  { label: "Maslak Ayazağa Caddesi, Sarıyer, İstanbul", street: "Maslak Ayazağa Caddesi", city: "İstanbul", state: "Sarıyer", postalCode: "34485", countryCode: "TR" },
  { label: "Maslak 1453, Sarıyer, İstanbul", street: "Maslak 1453", city: "İstanbul", state: "Sarıyer", postalCode: "34485", countryCode: "TR" },
  { label: "Maslak Meydan Sokak, Sarıyer, İstanbul", street: "Maslak Meydan Sokak", city: "İstanbul", state: "Sarıyer", postalCode: "34485", countryCode: "TR" },
  { label: "Maslak Metro İstasyonu, Sarıyer, İstanbul", street: "Maslak Metro İstasyonu", city: "İstanbul", state: "Sarıyer", postalCode: "34485", countryCode: "TR" },
  { label: "Nizami Street, Baku", street: "Nizami Street", city: "Baku", state: "Baku", postalCode: "AZ1000", countryCode: "AZ" },
  { label: "28 May Street, Baku", street: "28 May Street", city: "Baku", state: "Baku", postalCode: "AZ1000", countryCode: "AZ" },
  { label: "Neftchilar Avenue, Baku", street: "Neftchilar Avenue", city: "Baku", state: "Baku", postalCode: "AZ1000", countryCode: "AZ" },
  { label: "Friedrichstraße, Berlin", street: "Friedrichstraße", city: "Berlin", state: "Berlin", postalCode: "10117", countryCode: "DE" },
];
