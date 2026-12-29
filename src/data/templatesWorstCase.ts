/**
 * Worst-case Templates for stress testing the composer's template drawer: every value is one a real
 * account could produce. Meta allows 512 characters in a template name and 1,024 in a body.
 * Dev only; see useTemplateStressData.
 */
import { type TemplateRowData } from '../components/TemplatesHomePage';

const row = (displayId: string, name: string, preview: string, category: string, type = 'text'): TemplateRowData => ({
  id: `stress-${displayId}`,
  displayId,
  name,
  status: 'active',
  language: 'EN',
  type: type as TemplateRowData['type'],
  preview,
  category,
  businessTag: 'Main',
});

const BODY_1024 = 'Dear {}, your order {} has been packed and will reach you soon. '.repeat(17).slice(0, 1024);

export const WORST_CASE_TEMPLATES: TemplateRowData[] = [
  row('1284067', 'diwali_festive_sale_early_access_for_loyalty_members_north_region_2026_v3_final', 'Early access is live.', 'Marketing'),
  // Same start, different end: cutting the name off at the end makes these two look identical.
  row('09701', 'order_delivery_update_prepaid_hindi', 'नमस्ते {}! आपका ऑर्डर भेज दिया गया है और कल तक पहुँच जाएगा।', 'Utility'),
  row('09702', 'order_delivery_update_prepaid_english', 'Hello {}! Your order has shipped and arrives by tomorrow.', 'Utility'),
  row('09703', 'hi', 'Hi {}', 'Utility'),
  row('09704', 'full_length_body', BODY_1024, 'Utility'),
  row('09705', 'multi_line_offer', '*Big news!*\n\n• Flat 40% off\n• Free shipping\n\nShop now: https://example.com/collections/sale?utm_source=whatsapp&utm_campaign=diwali_2026', 'Marketing'),
  row('09706', 'arabic_welcome', 'مرحباً {}، شكراً لتسوقك معنا. تم شحن طلبك.', 'Utility'),
  row('09707', 'emoji_first', '👩🏽‍💻🎉🎁 Đặng Thị Ngọc Hân, your reward is ready', 'Marketing'),
  row('09708', 'markup_in_body', '<script>alert(1)</script> &amp; **bold**', 'Marketing'),
  row('09709', 'empty_body', '', 'Utility', 'image'),
  row('09710', 'category_from_api', 'Your appointment is confirmed for {}.', 'UTILITY'),
  row('09711', 'category_missing', 'We have updated our return policy.', ''),
  row('09712', 'otp_login', '{} is your verification code. For your security, do not share it.', 'Authentication'),
];

const CATEGORIES = ['Marketing', 'Utility', 'Authentication'];

export const HUGE_TEMPLATES: TemplateRowData[] = Array.from({ length: 1200 }, (_, i) =>
  row(String(20000 + i), `seasonal_campaign_${i + 1}`, 'Sale is live for {}.', CATEGORIES[i % 3]),
);
