export type Language = 'tr' | 'en' | 'fr';
export type Currency = 'TRY' | 'USD' | 'EUR';

export type GarmentType = 'tshirt' | 'sweatshirt' | 'hoodie';
export type TShirtColor = 'white' | 'black' | 'sea-blue' | 'red' | 'custom';
export type TShirtSide = 'front' | 'back' | 'left-arm' | 'right-arm';
export type TShirtSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type CraftMethod = 'pressing' | 'sewing';

export type ApprovalStatus =
  | 'not_required'
  | 'pending_approval'
  | 'approved'
  | 'changes_requested';

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'on_hold'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'failed';

export type OrderProductionStatus =
  | 'new_order'
  | 'awaiting_approval'
  | 'design_ready'
  | 'payment_confirmed'
  | 'production_pending'
  | 'printing'
  | 'quality_control'
  | 'shipped'
  | 'delivered';

export interface OrderStatusHistoryEntry {
  id: string;
  status: OrderStatus;
  previousStatus?: OrderStatus;
  note?: string;
  changedBy: string;
  createdAt: string;
  emailNotificationId?: string;
}

export type EmailNotificationType =
  | 'order_placed_customer'
  | 'order_placed_admin'
  | 'order_status_updated_customer'
  | 'order_status_updated_admin'
  | 'contact_message_admin'
  | 'new_review_admin'
  | 'admin_test';

export interface EmailNotificationRecord {
  id: string;
  type: EmailNotificationType;
  recipientEmail: string;
  recipientRole: 'customer' | 'admin';
  orderId?: string;
  orderCode?: string;
  subject: string;
  textBody: string;
  htmlBody: string;
  status: 'sent' | 'queued_for_gmail' | 'failed';
  deliveryChannel: 'smtp' | 'gmail_api' | 'pending';
  gmailMessageId?: string;
  errorMessage?: string;
  createdAt: string;
  sentAt?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  nameEn?: string;
  nameFr?: string;
  category: 'baby' | 'ready-tshirt';
  subcategory: string;
  price: number;
  compareAtPrice?: number;
  isPricePlaceholder?: boolean;
  description: string;
  descriptionEn?: string;
  descriptionFr?: string;
  details: string[];
  fabric?: string;
  images: string[];
  sizes: string[];
  colors?: TShirtColor[];
  garmentTypes?: GarmentType[];
  stock: number;
  featured?: boolean;
  customizable?: boolean;
  readyTemplateId?: string;
  createdAt: string;
}

export type DesignElementType = 'text' | 'image' | 'artwork';

export interface DesignElement {
  id: string;
  type: DesignElementType;
  /** Center X in normalized printable-area coordinates [0..100] */
  x: number;
  /** Center Y in normalized printable-area coordinates [0..100] */
  y: number;
  /** Width in normalized printable-area percentage [5..100] */
  width: number;
  /** Height in normalized printable-area percentage [5..100] */
  height: number;
  rotation: number;
  zIndex: number;
  opacity?: number;

  // Text properties
  text?: string;
  fontFamily?: string;
  fontSize?: number; // px in canonical 1000px-wide print space
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  color?: string;
  letterSpacing?: number;
  curveRadius?: number; // -100 to 100 (0 = straight)

  // Image properties
  imageUrl?: string;
  imageSource?: 'upload' | 'library';
  libraryPictureId?: string;
  originalFileName?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  cropX?: number; // 0..1
  cropY?: number; // 0..1
  cropW?: number; // 0..1
  cropH?: number; // 0..1

  // Artwork properties
  artworkId?: string;
  svgPath?: string;
  svgViewBox?: string;
  strokeWidth?: number;
}

export interface LibraryPictureItem {
  id: string;
  name: string;
  nameEn?: string;
  nameFr?: string;
  category: string;
  tags: string[];
  imageUrl: string;
  enabled: boolean;
}

export interface CustomTShirtDesign {
  id: string;
  name: string;
  garmentType: GarmentType;
  color: TShirtColor;
  customColorHex?: string;
  craftMethod: CraftMethod;
  size: TShirtSize;
  quantity: number;
  frontElements: DesignElement[];
  backElements: DesignElement[];
  leftArmElements: DesignElement[];
  rightArmElements: DesignElement[];
  frontPreviewDataUrl?: string;
  backPreviewDataUrl?: string;
  leftArmPreviewDataUrl?: string;
  rightArmPreviewDataUrl?: string;
  frontProductionUrl?: string;
  backProductionUrl?: string;
  leftArmProductionUrl?: string;
  rightArmProductionUrl?: string;
  requiresApproval?: boolean;
  approvalReasons?: string[];
  printAreaCm: { width: number; height: number };
  targetDpi: number;
  updatedAt: string;
}

export interface ArtworkItem {
  id: string;
  name: string;
  category: string;
  tags: string[];
  svgPath: string;
  viewBox: string;
  defaultColor: string;
  enabled: boolean;
}

export interface DesignTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  defaultColor: TShirtColor;
  defaultGarment?: GarmentType;
  price: number;
  frontElements: DesignElement[];
  backElements: DesignElement[];
  leftArmElements?: DesignElement[];
  rightArmElements?: DesignElement[];
  enabled: boolean;
}

export interface FontOption {
  id: string;
  name: string;
  family: string;
  styleLabel: string;
  enabled: boolean;
}

export interface QuantityDiscountTier {
  minQty: number;
  discountPercent: number;
}

export interface PricingConfig {
  whiteBasePrice: number;
  blackBasePrice: number;
  garmentSurcharges: Record<GarmentType, number>;
  sizeSurcharges: Record<string, number>;
  frontPrintFee: number;
  backPrintFee: number;
  armPrintFee: number;
  pressingFee: number;
  sewingFee: number;
  customColorFee: number;
  exchangeRates: Record<Currency, number>;
  quantityDiscounts: QuantityDiscountTier[];
  promoDiscountPercent: number;
  vatRate: number; // e.g., 10 for %10 KDV in Turkey textiles
  shippingFee: number;
  freeShippingThreshold: number;
  availableSizes: TShirtSize[];
  printAreaCm: { width: number; height: number };
  targetDpi: number;
  isPlaceholderPricing: boolean;
}

export interface DiscountCode {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderAmount: number;
  active: boolean;
  description: string;
}

export interface CartItem {
  id: string;
  kind: 'standard' | 'custom-tshirt';
  productId?: string;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  size?: string;
  color?: TShirtColor;
  customColorHex?: string;
  garmentType?: GarmentType;
  craftMethod?: CraftMethod;
  customDesign?: CustomTShirtDesign;
}

export interface OrderItem {
  id: string;
  kind: 'standard' | 'custom-tshirt';
  productId?: string;
  name: string;
  unitPrice: number;
  quantity: number;
  size?: string;
  color?: TShirtColor;
  customColorHex?: string;
  garmentType?: GarmentType;
  craftMethod?: CraftMethod;
  image: string;
  customDesign?: CustomTShirtDesign;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  district: string;
  address: string;
  postalCode: string;
  orderNote?: string;
  cargoProvider: 'yurtici' | 'aras' | 'mng' | 'surat';
  trackingNumber?: string;
  paymentMethod: 'wave' | 'bank_transfer' | 'cash_on_delivery';
  paymentStatus: 'awaiting_wave_integration' | 'awaiting_transfer' | 'cash_on_delivery' | 'paid';
  orderStatus: OrderStatus;
  statusHistory?: OrderStatusHistoryEntry[];
  productionStatus: OrderProductionStatus;
  requiresApproval?: boolean;
  approvalStatus?: ApprovalStatus;
  approvalNote?: string;
  currency?: Currency;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  discountCode?: string;
  shippingCost: number;
  vatIncludedAmount: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerReview {
  id: string;
  authorName: string;
  orderCode?: string;
  productName?: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: 'genel' | 'tasarim' | 'kargo' | 'iade';
}

export interface LegalDocument {
  id: string;
  slug: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface SiteContent {
  heroHeadline: string;
  heroSubheadline: string;
  designerBannerHeadline: string;
  designerBannerSubheadline: string;
  announcementText: string;
  showAnnouncement: boolean;
  whatsappPhone: string;
  displayPhone: string;
  contactEmail: string;
  adminNotificationEmail?: string;
  instagramHandle: string;
  atelierAddress: string;
  workingHours: string;
  aboutStory: string;
  bankTransferIban: string;
  bankAccountHolder: string;
}

export interface IntegrationStatus {
  waveConfigured: boolean;
  cargoApiConfigured: boolean;
  cargoProviderName: string;
  adminEmail?: string;
  smtpConfigured?: boolean;
  gmailOAuthConfigured?: boolean;
}

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface BootstrapPayload {
  products: Product[];
  pricing: PricingConfig;
  artworks: ArtworkItem[];
  libraryPictures: LibraryPictureItem[];
  templates: DesignTemplate[];
  fonts: FontOption[];
  discounts: DiscountCode[];
  faqs: FaqItem[];
  legalDocs: LegalDocument[];
  siteContent: SiteContent;
  reviews: CustomerReview[];
  integrations: IntegrationStatus;
}
