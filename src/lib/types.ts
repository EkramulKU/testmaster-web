export interface PaymentMethodOption {
  id: string;
  name: string;
  account_number: string;
  account_type: string;
  instructions: string;
  color: string;
  is_active: boolean;
}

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
  isbn: string;
  total_pages: number;
  regular_price: number;
  sale_price: number;
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  bkash_number: string;
  bkash_account_type: string;
  bkash_instructions: string;
  payment_methods: PaymentMethodOption[];
  cod_enabled: boolean;
  phone_primary: string;
  phone_secondary: string;
  facebook_page_url: string;
  facebook_group_url: string;
  telegram_url: string;
  description: string;
  cover_image_url: string;
  stock_status: "in_stock" | "pre_order" | "out_of_stock";
  sample_pdf_download_enabled: boolean;
  updated_at: string;
}

export interface SamplePdf {
  id: number;
  title: string;
  caption: string;
  filename: string;
  page_count: number;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface SamplePageImage {
  id: number;
  sample_id: number;
  page_index: number;
  width: number;
  height: number;
}

export interface PublicationPerson {
  id: number;
  person_type: "author" | "researcher";
  full_name: string;
  role: string;
  bio: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface VideoItem {
  id: string;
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
  id: string;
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
  payment_method: string;
  payment_method_label?: string;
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
  order_id: string;
  status: string;
  note: string;
  created_at: string;
}

export interface AdminActor {
  id: string;
  username: string;
  role: "superadmin" | "subadmin";
  canManageOrders: boolean;
  canAddVideos: boolean;
  canAddSamples: boolean;
}

export interface SubadminAccount {
  id: string;
  username: string;
  role: "superadmin" | "subadmin";
  can_add_videos: boolean;
  can_add_samples: boolean;
  is_active: boolean;
  created_at: string;
}

export interface AdminActivity {
  id: number;
  actor_id: string;
  actor_username: string;
  actor_role: "superadmin" | "subadmin";
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}
