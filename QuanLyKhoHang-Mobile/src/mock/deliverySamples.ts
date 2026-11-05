import { DeliveryQRPayload } from '../types';

export const MOCK_DELIVERY_PAYLOADS: Record<string, DeliveryQRPayload> = {
  apple: {
    nccCode: 'NCC-APL-VN',
    nccName: 'Apple Vietnam Authorised Distributor',
    poCode: 'PO-APL-2026-892',
    invoiceNo: 'VAT-APL-09124',
    deliveryDate: '2026-11-03',
    notes: 'Kiện hàng nguyên seal đợt 1 tháng 11/2026',
    items: [
      {
        sku: 'IPHONE-16-PRO-256',
        name: 'iPhone 16 Pro 256GB Titan Tự Nhiên',
        category: 'Điện thoại di động',
        qty: 5,
        price: 28990000,
        hasImei: true,
        imeis: [
          '358923110948201',
          '358923110948202',
          '358923110948203',
          '358923110948204',
          '358923110948205',
        ],
      },
      {
        sku: 'IPAD-PRO-M4-11',
        name: 'iPad Pro 11-inch M4 WiFi 256GB',
        category: 'Máy tính bảng',
        qty: 3,
        price: 24500000,
        hasImei: true,
        imeis: [
          'DLXN9028PKM1',
          'DLXN9028PKM2',
          'DLXN9028PKM3',
        ],
      },
      {
        sku: 'APL-ADAPTER-20W',
        name: 'Củ sạc Apple USB-C 20W Chính Hãng',
        category: 'Phụ kiện',
        qty: 20,
        price: 490000,
        hasImei: false,
        imeis: [],
      },
    ],
  },
  samsung: {
    nccCode: 'NCC-SS-VN',
    nccName: 'Samsung Electronics Vietnam',
    poCode: 'PO-SEC-2026-441',
    invoiceNo: 'VAT-SS-88912',
    deliveryDate: '2026-11-03',
    notes: 'Lô hàng flagship bàn giao Kho Tổng',
    items: [
      {
        sku: 'SS-S24-ULTRA-512',
        name: 'Samsung Galaxy S24 Ultra 512GB Titanium Grey',
        category: 'Điện thoại di động',
        qty: 4,
        price: 31990000,
        hasImei: true,
        imeis: [
          '357812903341901',
          '357812903341902',
          '357812903341903',
          '357812903341904',
        ],
      },
      {
        sku: 'SS-WATCH-7-44',
        name: 'Samsung Galaxy Watch 7 44mm Bluetooth',
        category: 'Đồng hồ thông minh',
        qty: 3,
        price: 6990000,
        hasImei: true,
        imeis: [
          'R5AN8019401',
          'R5AN8019402',
          'R5AN8019403',
        ],
      },
    ],
  },
};

