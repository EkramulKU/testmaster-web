export interface BookSettings {
  id: number;
  title: string;
  subtitle: string;
  hero_badge: string;
  author_name: string;
  author_credentials: string;
  research_team: string;
  publisher_name: string;
  publisher_address: string;
  edition: string;
  total_pages: number;
  regular_price: number;
  sale_price: number;
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  bkash_number: string;
  bkash_account_type: string;
  bkash_instructions: string;
  phone_primary: string;
  phone_secondary: string;
  facebook_page_url: string;
  facebook_group_url: string;
  telegram_url: string;
  description: string;
  cover_image_url: string;
  stock_status: "in_stock" | "pre_order" | "out_of_stock";
  updated_at: string;
}

export interface SamplePage {
  id: number;
  title: string;
  caption: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface VideoItem {
  id: number;
  title: string;
  description: string;
  youtube_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "unpaid" | "pending_verification" | "verified";

export interface Order {
  id: number;
  tracking_code: string;
  customer_name: string;
  phone: string;
  email: string;
  district: string;
  delivery_zone: "inside_dhaka" | "outside_dhaka";
  address: string;
  quantity: number;
  unit_price: number;
  delivery_charge: number;
  total_amount: number;
  payment_method: "bkash" | "cod";
  bkash_sender_number: string;
  bkash_trx_id: string;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  courier_name: string;
  courier_tracking_no: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

export interface OrderHistoryItem {
  id: number;
  order_id: number;
  status: string;
  note: string;
  created_at: string;
}
