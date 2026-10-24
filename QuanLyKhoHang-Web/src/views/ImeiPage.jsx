import React, { useState, useMemo } from 'react';
import {
  Keyboard,
  Trash2,
  Smartphone,
  Laptop,
  Cpu,
  Search,
  HardDrive,
  Palette,
  Check,
  Sparkles,
  Layers,
  Building2,
  UserCheck,
  Watch,
  Plus,
  RefreshCw,
  Zap
} from 'lucide-react';

// Danh sách đầy đủ các Dòng máy & linh kiện điện tử có Serial / IMEI phục vụ KLTN
const POPULAR_MODELS = [
  // 1. ĐIỆN THOẠI (SMARTPHONE) - Quản lý mã IMEI (15 số)
  { name: 'iPhone 16 Pro Max', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 16 Pro', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 16 Plus', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 16', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 15 Pro Max', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 15 Pro', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 15', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 14 Pro Max', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'iPhone 13', category: 'Smartphone', brand: 'Apple', group: '📱 Apple iPhone' },
  { name: 'Galaxy S24 Ultra', category: 'Smartphone', brand: 'Samsung', group: '📱 Samsung Galaxy' },
  { name: 'Galaxy S24+', category: 'Smartphone', brand: 'Samsung', group: '📱 Samsung Galaxy' },
  { name: 'Galaxy Z Fold6', category: 'Smartphone', brand: 'Samsung', group: '📱 Samsung Galaxy' },
  { name: 'Galaxy Z Flip6', category: 'Smartphone', brand: 'Samsung', group: '📱 Samsung Galaxy' },
  { name: 'Galaxy A55 5G', category: 'Smartphone', brand: 'Samsung', group: '📱 Samsung Galaxy' },
  { name: 'Xiaomi 14 Ultra', category: 'Smartphone', brand: 'Xiaomi', group: '📱 Xiaomi & Khác' },
  { name: 'Redmi Note 13 Pro+ 5G', category: 'Smartphone', brand: 'Xiaomi', group: '📱 Xiaomi & Khác' },
  { name: 'OPPO Find N3 (Màn gập)', category: 'Smartphone', brand: 'OPPO', group: '📱 Xiaomi & Khác' },
  { name: 'OPPO Reno12 Pro 5G', category: 'Smartphone', brand: 'OPPO', group: '📱 Xiaomi & Khác' },
  { name: 'ASUS ROG Phone 8 Pro', category: 'Smartphone', brand: 'ASUS', group: '📱 Gaming Phone' },
  { name: 'Nubia Red Magic 9 Pro', category: 'Smartphone', brand: 'Nubia', group: '📱 Gaming Phone' },

  // 2. MÁY TÍNH / LAPTOP (PC / MACBOOK) - Quản lý số Serial máy
  { name: 'MacBook Pro 16 inch M3 Max', category: 'Laptop / MacBook', brand: 'Apple', group: '💻 Apple MacBook' },
  { name: 'MacBook Pro 14 inch M3 Pro', category: 'Laptop / MacBook', brand: 'Apple', group: '💻 Apple MacBook' },
  { name: 'MacBook Air 15 inch M3', category: 'Laptop / MacBook', brand: 'Apple', group: '💻 Apple MacBook' },
  { name: 'MacBook Air 13 inch M2', category: 'Laptop / MacBook', brand: 'Apple', group: '💻 Apple MacBook' },
  { name: 'Dell XPS 16 9640 Core Ultra', category: 'Laptop / MacBook', brand: 'Dell', group: '💻 Laptop Windows' },
  { name: 'Dell Inspiron 16 Plus', category: 'Laptop / MacBook', brand: 'Dell', group: '💻 Laptop Windows' },
  { name: 'ASUS Zenbook 14 OLED', category: 'Laptop / MacBook', brand: 'ASUS', group: '💻 Laptop Windows' },
  { name: 'ASUS ROG Zephyrus G16', category: 'Laptop / MacBook', brand: 'ASUS', group: '💻 Laptop Windows' },
  { name: 'Lenovo ThinkPad X1 Carbon Gen 12', category: 'Laptop / MacBook', brand: 'Lenovo', group: '💻 Laptop Windows' },
  { name: 'Lenovo Legion Pro 5 Gaming', category: 'Laptop / MacBook', brand: 'Lenovo', group: '💻 Laptop Windows' },
  { name: 'HP Spectre x360 14 2-in-1', category: 'Laptop / MacBook', brand: 'HP', group: '💻 Laptop Windows' },
  { name: 'Acer Predator Helios 16', category: 'Laptop / MacBook', brand: 'Acer', group: '💻 Laptop Windows' },

  // 3. Ổ CỨNG (SSD / HDD) - Quản lý số Serial ổ cứng
  { name: 'SSD Samsung 990 Pro PCIe 4.0 NVMe', category: 'Ổ cứng (SSD / HDD)', brand: 'Samsung', group: '💾 Ổ cứng SSD M.2 & Di Động' },
  { name: 'SSD Samsung 990 EVO PCIe 5.0', category: 'Ổ cứng (SSD / HDD)', brand: 'Samsung', group: '💾 Ổ cứng SSD M.2 & Di Động' },
  { name: 'SSD WD Black SN850X Heatsink', category: 'Ổ cứng (SSD / HDD)', brand: 'Western Digital', group: '💾 Ổ cứng SSD M.2 & Di Động' },
  { name: 'SSD Kingston KC3000 PCIe 4.0', category: 'Ổ cứng (SSD / HDD)', brand: 'Kingston', group: '💾 Ổ cứng SSD M.2 & Di Động' },
  { name: 'SSD Kingston NV2 PCIe 4.0', category: 'Ổ cứng (SSD / HDD)', brand: 'Kingston', group: '💾 Ổ cứng SSD M.2 & Di Động' },
  { name: 'SSD Crucial T500 PCIe 4.0 NVMe', category: 'Ổ cứng (SSD / HDD)', brand: 'Crucial', group: '💾 Ổ cứng SSD M.2 & Di Động' },
  { name: 'Ổ cứng di động SanDisk Extreme E61', category: 'Ổ cứng (SSD / HDD)', brand: 'SanDisk', group: '💾 Ổ cứng SSD M.2 & Di Động' },
  { name: 'Ổ cứng di động Seagate One Touch', category: 'Ổ cứng (SSD / HDD)', brand: 'Seagate', group: '💾 Ổ cứng SSD M.2 & Di Động' },

  // 4. CARD MÀN HÌNH (VGA / GPU) - Quản lý số Serial bo mạch
  { name: 'ASUS ROG Strix GeForce RTX 4090 24GB', category: 'Card màn hình (VGA)', brand: 'ASUS', group: '🎮 Card màn hình (VGA)' },
  { name: 'MSI GeForce RTX 4080 Super Gaming X 16GB', category: 'Card màn hình (VGA)', brand: 'MSI', group: '🎮 Card màn hình (VGA)' },
  { name: 'GIGABYTE GeForce RTX 4070 Ti Super 16GB', category: 'Card màn hình (VGA)', brand: 'GIGABYTE', group: '🎮 Card màn hình (VGA)' },
  { name: 'ASUS TUF Gaming GeForce RTX 4070 Super 12GB', category: 'Card màn hình (VGA)', brand: 'ASUS', group: '🎮 Card màn hình (VGA)' },
  { name: 'MSI GeForce RTX 4060 Ti Ventus 2X 8GB', category: 'Card màn hình (VGA)', brand: 'MSI', group: '🎮 Card màn hình (VGA)' },
  { name: 'AMD Radeon RX 7900 XTX 24GB Gaming', category: 'Card màn hình (VGA)', brand: 'AMD', group: '🎮 Card màn hình (VGA)' },
  { name: 'Colorful iGame GeForce RTX 4080 Ultra W', category: 'Card màn hình (VGA)', brand: 'Colorful', group: '🎮 Card màn hình (VGA)' },

  // 5. THIẾT BỊ KHÁC CÓ IMEI / SERIAL (Smartwatch LTE, iPad 5G, Router SIM...)
  { name: 'Apple Watch Series 10 46mm GPS + LTE (IMEI)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'Apple', group: '⌚ Thiết bị khác có IMEI / S/N' },
  { name: 'Apple Watch Ultra 2 Titanium 49mm LTE (IMEI)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'Apple', group: '⌚ Thiết bị khác có IMEI / S/N' },
  { name: 'Samsung Galaxy Watch Ultra 4G eSIM (IMEI)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'Samsung', group: '⌚ Thiết bị khác có IMEI / S/N' },
  { name: 'iPad Pro 13 inch M4 5G Cellular (IMEI)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'Apple', group: '⌚ Thiết bị khác có IMEI / S/N' },
  { name: 'iPad Air 11 inch M2 5G Cellular (IMEI)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'Apple', group: '⌚ Thiết bị khác có IMEI / S/N' },
  { name: 'Router phát Wifi 5G Netgear Nighthawk (IMEI)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'Netgear', group: '⌚ Thiết bị khác có IMEI / S/N' },
  { name: 'Router 5G ZTE MC888 Ultra có khe SIM (IMEI)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'ZTE', group: '⌚ Thiết bị khác có IMEI / S/N' },
  { name: 'Màn hình ASUS ROG Swift OLED PG32UCDM (Serial)', category: 'Thiết bị khác (Smartwatch, Router...)', brand: 'ASUS', group: '⌚ Thiết bị khác có IMEI / S/N' }
];

// Danh mục định nghĩa
const HARDWARE_CATEGORIES = [
  { id: 'ALL', name: 'Tất cả', icon: Layers },
  { id: 'Smartphone', name: 'Điện thoại', icon: Smartphone, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { id: 'Laptop / MacBook', name: 'Máy tính', icon: Laptop, color: 'text-blue-700 bg-blue-50 border-blue-200' },
  { id: 'Ổ cứng (SSD / HDD)', name: 'Ổ cứng (SSD)', icon: HardDrive, color: 'text-purple-700 bg-purple-50 border-purple-200' },
  { id: 'Card màn hình (VGA)', name: 'Card VGA', icon: Cpu, color: 'text-rose-700 bg-rose-50 border-rose-200' },
  { id: 'Thiết bị khác (Smartwatch, Router...)', name: 'Khác có IMEI', icon: Watch, color: 'text-amber-700 bg-amber-50 border-amber-200' }
];

export default function ImeiPage({
  imeiInput,
  setImeiInput,
  selectedSku,
  setSelectedSku,
  products,
  setProducts,
  suppliers = [],
  devices,
  onAddImei,
  onRemoveImei,
  showAlert
}) {
  // Lọc theo Hạng mục thiết bị: 'ALL' | 'Smartphone' | 'Laptop / MacBook' | 'Ổ cứng (SSD / HDD)' | 'Card màn hình (VGA)' | 'Thiết bị khác...'
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Chế độ tìm: 'search' (Tìm kiếm nhanh) hoặc 'filter' (Bộ lọc thuộc tính chi tiết)
  const [mode, setMode] = useState('search');
  const [searchTerm, setSearchTerm] = useState('');

  // Lọc theo trạng thái IMEI: 'ALL' | 'Trong kho' | 'Chờ duyệt' | 'Đã xuất'
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Bộ chọn chi tiết
  const [selectedModel, setSelectedModel] = useState('iPhone 16 Pro Max');
  const [selectedStorage, setSelectedStorage] = useState('256GB');
  const [selectedColor, setSelectedColor] = useState('Titan Tự Nhiên');

  // Nguồn nhập máy / Nhà cung cấp
  const [selectedSupplier, setSelectedSupplier] = useState(
    suppliers[0]?.name || 'Công ty TNHH Apple Việt Nam'
  );
  const [customerInfo, setCustomerInfo] = useState('');

  const isCustomerBuyback =
    selectedSupplier?.toLowerCase().includes('khách hàng') ||
    selectedSupplier?.toLowerCase().includes('kh');

  // State cho Thêm thiết bị mới (Người dùng tự nhập để thêm trực tiếp vào bảng)
  const [customDeviceName, setCustomDeviceName] = useState('');
  const [customCategory, setCustomCategory] = useState('Smartphone');
  const [customModel, setCustomModel] = useState('');
  const [customStorage, setCustomStorage] = useState('256GB');
  const [customColor, setCustomColor] = useState('Đen Tiêu Chuẩn');
  const [customImeiCode, setCustomImeiCode] = useState('');

  // Sản phẩm đang được chọn
  const currentProduct = useMemo(() => {
    return products.find((p) => p.sku === selectedSku) || products[0];
  }, [products, selectedSku]);

  // Kiểm tra thiết bị có quản lý theo IMEI (15 số) hay Serial Number (S/N)
  const isImeiFormat = useMemo(() => {
    if (!currentProduct) return true;
    const cat = currentProduct.category;
    const name = currentProduct.name?.toLowerCase() || '';
    return (
      cat === 'Smartphone' ||
      name.includes('imei') ||
      name.includes('lte') ||
      name.includes('cellular') ||
      name.includes('4g') ||
      name.includes('5g')
    );
  }, [currentProduct]);

  // Tùy biến dung lượng phù hợp theo hạng mục đang chọn
  const storageOptions = useMemo(() => {
    const cat = currentProduct?.category || selectedCategory;
    if (cat === 'Card màn hình (VGA)') return ['8GB VRAM', '12GB VRAM', '16GB VRAM', '24GB VRAM'];
    if (cat === 'Ổ cứng (SSD / HDD)') return ['250GB', '500GB', '1TB', '2TB', '4TB'];
    return ['64GB', '128GB', '256GB', '512GB', '1TB', '2TB'];
  }, [currentProduct, selectedCategory]);

  // Tùy biến màu sắc / phiên bản theo hạng mục
  const colorOptions = useMemo(() => {
    const cat = currentProduct?.category || selectedCategory;
    if (cat === 'Card màn hình (VGA)') {
      return [
        { name: 'ROG Strix Đen Led RGB', hex: '#0f172a' },
        { name: 'TUF Gaming Đen Nhám', hex: '#1e293b' },
        { name: 'Gaming X Slim Đen Đỏ', hex: '#b91c1c' },
        { name: 'Bản kỷ niệm Trắng (White)', hex: '#f8fafc' },
        { name: 'AORUS Master Led LCD', hex: '#ea580c' }
      ];
    }
    if (cat === 'Ổ cứng (SSD / HDD)') {
      return [
        { name: 'Đen Tản Nhiệt (Heatsink)', hex: '#18181b' },
        { name: 'Đen M.2 Chuẩn', hex: '#27272a' },
        { name: 'Bạc Nhôm Di Động', hex: '#cbd5e1' },
        { name: 'Xanh Rêu Chống Sốc', hex: '#15803d' },
        { name: 'Cam Chống Rơi Vỡ', hex: '#f97316' }
      ];
    }
    return [
      { name: 'Titan Tự Nhiên', hex: '#9e9589' },
      { name: 'Titan Sa Mạc', hex: '#cbb39c' },
      { name: 'Titan Đen', hex: '#2f2f31' },
      { name: 'Titan Trắng', hex: '#f2f1ed' },
      { name: 'Titan Xanh (Blue)', hex: '#394553' },
      { name: 'Xanh Mint', hex: '#bde7d4' },
      { name: 'Xám Titan', hex: '#797b7e' },
      { name: 'Đen Không Gian', hex: '#1e1e20' },
      { name: 'Bạc (Silver)', hex: '#e1e2e5' },
      { name: 'Vàng Ánh Kim', hex: '#eed29d' },
      { name: 'Hồng Pastel', hex: '#f4d8d9' },
      { name: 'Đỏ (PRODUCT RED)', hex: '#c41e3a' }
    ];
  }, [currentProduct, selectedCategory]);

  // Lọc sản phẩm theo tìm kiếm + hạng mục
  const searchResults = useMemo(() => {
    let list = products.filter((p) => p.status === 'active');
    if (selectedCategory !== 'ALL') {
      list = list.filter((p) => p.category === selectedCategory);
    }
    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter((p) => {
      const matchName = p.name?.toLowerCase().includes(term);
      const matchModel = p.model?.toLowerCase().includes(term);
      const matchStorage = p.storage?.toLowerCase().includes(term);
      const matchColor = p.color?.toLowerCase().includes(term);
      const matchSku = p.sku?.toLowerCase().includes(term);
      const matchCat = p.category?.toLowerCase().includes(term);
      return matchName || matchModel || matchStorage || matchColor || matchSku || matchCat;
    });
  }, [products, searchTerm, selectedCategory]);

  // Lọc danh sách POPULAR_MODELS theo hạng mục
  const filteredPopularModels = useMemo(() => {
    if (selectedCategory === 'ALL') return POPULAR_MODELS;
    return POPULAR_MODELS.filter((m) => m.category === selectedCategory);
  }, [selectedCategory]);

  // Áp dụng biến thể Model + Dung lượng + Màu sắc
  const handleApplyVariant = (model, storage, color) => {
    setSelectedModel(model);
    setSelectedStorage(storage);
    setSelectedColor(color);

    const existing = products.find(
      (p) =>
        (p.model?.toLowerCase() === model.toLowerCase() || p.name?.toLowerCase().includes(model.toLowerCase())) &&
        p.storage === storage &&
        p.color?.toLowerCase() === color.toLowerCase()
    );

    if (existing) {
      setSelectedSku(existing.sku);
      if (showAlert) showAlert(`Đã chọn: ${existing.name}`);
    } else {
      const colorObj = colorOptions.find((c) => c.name === color);
      const modelObj = POPULAR_MODELS.find((m) => m.name === model);
      const category = modelObj?.category || selectedCategory !== 'ALL' ? selectedCategory : 'Smartphone';

      const cleanModelCode = model.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
      const cleanStorageCode = storage.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
      const cleanColorCode = color.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
      const newSku = `SP-${cleanModelCode}-${cleanStorageCode}-${cleanColorCode}`;

      const newProduct = {
        sku: newSku,
        name: `${model} ${storage} ${color}`,
        model: model,
        storage: storage,
        color: color,
        colorHex: colorObj?.hex || '#94a3b8',
        category: category,
        imeiRequired: true,
        stock: 10,
        status: 'active'
      };

      if (setProducts) {
        setProducts((prev) => [newProduct, ...prev]);
      }
      setSelectedSku(newSku);
      if (showAlert) showAlert(`Đã tạo phiên bản: ${newProduct.name}`);
    }
  };

  // Thêm thiết bị mới do người dùng tự nhập trực tiếp vào bảng (bắt buộc nhập mã)
  const handleAddCustomDevice = (e) => {
    e?.preventDefault?.();
    const name = customDeviceName.trim();
    if (!name) {
      if (showAlert) showAlert('Vui lòng nhập tên thiết bị!');
      return;
    }
    const finalCode = customImeiCode.trim().toUpperCase();
    if (!finalCode) {
      if (showAlert) showAlert('Vui lòng tự nhập mã Serial / IMEI cho thiết bị mới!');
      return;
    }
    const cleanNameCode = name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'DEV';
    const cleanStorageCode = (customStorage || 'STD').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
    const newSku = `SP-${cleanNameCode}-${cleanStorageCode}-${Math.floor(100 + Math.random() * 900)}`;

    const newProd = {
      sku: newSku,
      name: `${name} ${customStorage} ${customColor}`.trim(),
      model: customModel.trim() || name,
      storage: customStorage,
      color: customColor,
      colorHex: '#3b82f6',
      category: customCategory,
      imeiRequired: true,
      stock: 0,
      status: 'active'
    };

    const finalSupplier = isCustomerBuyback
      ? (customerInfo.trim() ? `Mua từ KH: ${customerInfo.trim()}` : 'Thu mua từ khách hàng')
      : selectedSupplier;

    onAddImei(null, finalSupplier, finalCode, newProd);
    setSelectedSku(newSku);
    setCustomDeviceName('');
    setCustomModel('');
    setCustomImeiCode('');
    setMode('search');
  };

  // Tra cứu thông tin máy
  const getDeviceInfo = (sku) => {
    return products.find((p) => p.sku === sku) || { name: sku, model: sku, storage: '', color: '', category: 'Khác' };
  };

  // Helper lấy Badge & Icon hạng mục
  const getCategoryMeta = (cat) => {
    const found = HARDWARE_CATEGORIES.find((c) => c.id === cat || cat?.includes(c.name));
    return found || { name: cat || 'Thiết bị', icon: Cpu, color: 'text-slate-700 bg-slate-100 border-slate-200' };
  };

  // Thống kê thiết bị theo từng nhóm trong phiếu
  const groupStats = useMemo(() => {
    return devices.reduce((acc, d) => {
      const info = getDeviceInfo(d.sku);
      const cat = info.category || 'Khác';
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});
  }, [devices, products]);

  // Thống kê theo trạng thái IMEI (Trong kho / Chờ duyệt / Đã xuất)
  const statusCounts = useMemo(() => {
    return {
      all: devices.length,
      inStock: devices.filter(d => (d.status || 'Trong kho') === 'Trong kho').length,
      pending: devices.filter(d => d.status === 'Chờ duyệt').length,
      exported: devices.filter(d => d.status === 'Đã xuất').length
    };
  }, [devices]);

  // Danh sách thiết bị sau khi lọc theo trạng thái
  const displayedDevices = useMemo(() => {
    if (statusFilter === 'ALL') return devices;
    return devices.filter(d => (d.status || 'Trong kho') === statusFilter);
  }, [devices, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Quản lý Thiết bị &amp; Nhập mã Serial / IMEI</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Phân loại chi tiết: <b>Điện thoại</b>, <b>Máy tính</b>, <b>Ổ cứng (SSD/HDD)</b>, <b>Card màn hình (VGA)</b> và <b>Thiết bị khác có IMEI</b>.
        </p>
      </div>

      {/* THANH BỘ LỌC HẠNG MỤC PHẦN CỨNG CHÍNH */}
      <div className="bg-white p-3 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>Phân loại hạng mục phần cứng:</span>
          </span>
          <span className="text-xs text-blue-700 font-semibold bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
            {selectedCategory === 'ALL' ? 'Tất cả 5 nhóm thiết bị' : selectedCategory}
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
          {HARDWARE_CATEGORIES.map(({ id, name, icon: Icon }) => {
            const isActive = selectedCategory === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSelectedCategory(id);
                  const matching = products.filter((p) => id === 'ALL' || p.category === id);
                  if (matching.length > 0 && !matching.some((p) => p.sku === selectedSku)) {
                    setSelectedSku(matching[0].sku);
                    setSelectedModel(matching[0].model || matching[0].name);
                  }
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span className="truncate">{name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CỘT TRÁI: TÌM KIẾM & CHỌN THIẾT BỊ NẠP SERIAL/IMEI (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white text-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200">
            {/* Chuyển chế độ tìm kiếm */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center space-x-2">
                <Smartphone className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-800 text-sm">Lựa chọn thiết bị</h3>
              </div>
              <div className="flex bg-slate-100 p-0.5 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMode('search')}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center space-x-1 ${
                    mode === 'search' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Tìm nhanh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('filter')}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center space-x-1 ${
                    mode === 'filter' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Cấu hình</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className={`px-2.5 py-1 rounded-lg transition-all flex items-center space-x-1 ${
                    mode === 'create' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Thiết bị mới</span>
                </button>
              </div>
            </div>

            {/* CHẾ ĐỘ 1: TÌM KIẾM NHANH */}
            {mode === 'search' && (
              <div className="space-y-3 mb-4">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="VD: 16 promax, 990 pro, rtx 4090, apple watch..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-3 text-xs text-slate-400 hover:text-slate-600"
                    >
                      Xóa
                    </button>
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                  {searchResults.map((p) => {
                    const isSelected = p.sku === selectedSku;
                    const meta = getCategoryMeta(p.category);
                    const CatIcon = meta.icon;

                    return (
                      <div
                        key={p.sku}
                        onClick={() => {
                          setSelectedSku(p.sku);
                          setSelectedModel(p.model || p.name);
                        }}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-100'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: p.colorHex || '#94a3b8' }}
                            title={p.color}
                          />
                          <div>
                            <div className="flex items-center space-x-2">
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded border flex items-center space-x-1 ${meta.color}`}
                              >
                                <CatIcon className="w-3 h-3" />
                                <span>{meta.name}</span>
                              </span>
                              <p className="text-xs font-bold text-slate-800 truncate max-w-[200px]">{p.name}</p>
                            </div>
                            <div className="flex items-center space-x-2 mt-1 text-[11px] text-slate-500">
                              <span className="font-semibold text-blue-600">{p.storage || 'Tiêu chuẩn'}</span>
                              <span>•</span>
                              <span>{p.color || 'Mặc định'}</span>
                              <span>•</span>
                              <span className="font-mono text-slate-400">{p.sku}</span>
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                      </div>
                    );
                  })}
                  {searchResults.length === 0 && (
                    <p className="text-center py-4 text-xs text-slate-400">
                      Không tìm thấy thiết bị nào khớp với từ khóa "{searchTerm}".
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* CHẾ ĐỘ 2: BỘ LỌC CHI TIẾT */}
            {mode === 'filter' && (
              <div className="space-y-4 mb-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                {/* 1. Chọn Dòng máy / Model theo nhóm */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                    <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                    <span>1. Dòng sản phẩm / Model ({filteredPopularModels.length} mẫu)</span>
                  </label>
                  <select
                    value={selectedModel}
                    onChange={(e) => handleApplyVariant(e.target.value, selectedStorage, selectedColor)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    {Object.entries(
                      filteredPopularModels.reduce((acc, m) => {
                        const g = m.group || 'Khác';
                        if (!acc[g]) acc[g] = [];
                        acc[g].push(m);
                        return acc;
                      }, {})
                    ).map(([grp, items]) => (
                      <optgroup key={grp} label={grp}>
                        {items.map((m) => (
                          <option key={m.name} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {/* 2. Chọn Dung lượng / VRAM */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                    <HardDrive className="w-3.5 h-3.5 text-indigo-600" />
                    <span>2. Dung lượng bộ nhớ / VRAM</span>
                  </label>
                  <div className="grid grid-cols-4 md:grid-cols-5 gap-1">
                    {storageOptions.map((gb) => (
                      <button
                        key={gb}
                        type="button"
                        onClick={() => handleApplyVariant(selectedModel, gb, selectedColor)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all border ${
                          selectedStorage === gb
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {gb}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Chọn Màu sắc / Bản tản nhiệt */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                    <Palette className="w-3.5 h-3.5 text-amber-500" />
                    <span>3. Màu sắc / Phiên bản thiết kế</span>
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {colorOptions.map((c) => {
                      const isColorActive = selectedColor === c.name;
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => handleApplyVariant(selectedModel, selectedStorage, c.name)}
                          className={`py-1.5 px-2 rounded-xl text-xs font-medium transition-all border flex items-center space-x-2 ${
                            isColorActive
                              ? 'bg-blue-50 text-blue-700 border-blue-400 font-semibold'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span className="truncate">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* CHẾ ĐỘ 3: THÊM THIẾT BỊ MỚI TỰ NHẬP TRỰC TIẾP VÀO BẢNG */}
            {mode === 'create' && (
              <form onSubmit={handleAddCustomDevice} className="space-y-3.5 mb-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="text-xs font-bold text-slate-700 uppercase flex items-center space-x-1.5">
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <span>Nhập thông tin thiết bị mới</span>
                  </span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    Thêm trực tiếp vào bảng
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tên thiết bị *</label>
                  <input
                    type="text"
                    required
                    value={customDeviceName}
                    onChange={(e) => setCustomDeviceName(e.target.value)}
                    placeholder="VD: iPad Pro 13 inch M4 5G, Tai nghe AirPods Pro 2..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Hạng mục</label>
                    <select
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {HARDWARE_CATEGORIES.filter((c) => c.id !== 'ALL').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Model / Dòng máy</label>
                    <input
                      type="text"
                      value={customModel}
                      onChange={(e) => setCustomModel(e.target.value)}
                      placeholder="VD: iPad Pro M4..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Dung lượng / Bộ nhớ</label>
                    <input
                      type="text"
                      value={customStorage}
                      onChange={(e) => setCustomStorage(e.target.value)}
                      placeholder="VD: 256GB, 1TB..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Màu sắc / Phiên bản</label>
                    <input
                      type="text"
                      value={customColor}
                      onChange={(e) => setCustomColor(e.target.value)}
                      placeholder="VD: Đen Không Gian, Bạc..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nguồn nhập hàng / Nhà cung cấp</label>
                  <select
                    value={selectedSupplier}
                    onChange={(e) => setSelectedSupplier(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <optgroup label="🏢 Nhà phân phối / Hãng chính thức">
                      {suppliers
                        .filter((s) => !s.id?.includes('KH') && !s.name?.toLowerCase().includes('khách hàng'))
                        .map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name} ({s.id})
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="👤 Thu mua từ khách hàng">
                      <option value="Thu mua từ khách hàng (Thu cũ đổi mới)">
                        👤 Thu mua từ khách hàng (Mua lại máy cũ / Thu cũ đổi mới)
                      </option>
                    </optgroup>
                  </select>
                </div>

                {isCustomerBuyback && (
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 space-y-1">
                    <label className="font-bold text-emerald-800 text-xs flex items-center space-x-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Thông tin khách hàng bán máy:</span>
                    </label>
                    <input
                      type="text"
                      value={customerInfo}
                      onChange={(e) => setCustomerInfo(e.target.value)}
                      placeholder="VD: Anh Nam - 0988 123 456"
                      className="w-full bg-white border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {customCategory === 'Smartphone'
                        ? 'Mã IMEI thiết bị (15 chữ số) *'
                        : 'Số Serial thiết bị (S/N trên vỏ / bo mạch) *'}
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {customCategory === 'Smartphone'
                        ? `${customImeiCode.trim().length}/15 số`
                        : 'Serial 6-25 ký tự'}
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={customImeiCode}
                    onChange={(e) => setCustomImeiCode(e.target.value.replace(/\s+/g, ''))}
                    maxLength={customCategory === 'Smartphone' ? 15 : 25}
                    placeholder={
                      customCategory === 'Smartphone'
                        ? 'Nhập đúng 15 chữ số IMEI (VD: 356982110482915)'
                        : 'Nhập số Serial (VD: S6B0NF0W123456K)'
                    }
                    className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono text-blue-600 outline-none focus:border-blue-500 font-semibold"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    * Bắt buộc tự nhập mã {customCategory === 'Smartphone' ? 'IMEI (15 số)' : 'Serial (S/N)'} cho thiết bị mới.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-sm transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm thiết bị vào bảng</span>
                </button>
              </form>
            )}

            {/* THẺ XEM TRƯỚC VÀ FORM NHẬP IMEI KHI Ở CHẾ ĐỘ TÌM KIẾM / CẤU HÌNH */}
            {mode !== 'create' && currentProduct && (
              <>
                {/* THẺ XEM TRƯỚC THIẾT BỊ ĐƯỢC CHỌN */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 mb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                        {(() => {
                          const meta = getCategoryMeta(currentProduct.category);
                          const Icon = meta.icon;
                          return <Icon className="w-5 h-5" />;
                        })()}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                            {currentProduct.category}
                          </span>
                          <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md font-semibold">
                            {isImeiFormat ? 'QUẢN LÝ IMEI' : 'QUẢN LÝ SERIAL (S/N)'}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 mt-0.5">{currentProduct.name}</h4>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                    <span className="bg-white border border-blue-200 text-blue-700 font-bold px-2.5 py-1 rounded-lg">
                      💾 {currentProduct.storage || 'Tiêu chuẩn'}
                    </span>
                    <span className="bg-white border border-slate-200 text-slate-700 font-medium px-2.5 py-1 rounded-lg flex items-center space-x-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-slate-300"
                        style={{ backgroundColor: currentProduct.colorHex || '#94a3b8' }}
                      />
                      <span>{currentProduct.color || 'Mặc định'}</span>
                    </span>
                    <span className="bg-white border border-blue-200 text-slate-700 font-medium px-2.5 py-1 rounded-lg flex items-center space-x-1.5">
                      {isCustomerBuyback ? (
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Building2 className="w-3.5 h-3.5 text-blue-600" />
                      )}
                      <span className="truncate max-w-[150px] font-semibold text-blue-700">
                        {isCustomerBuyback && customerInfo.trim()
                          ? `Mua KH: ${customerInfo.trim()}`
                          : selectedSupplier}
                      </span>
                    </span>
                  </div>
                </div>

                {/* FORM NHẬP IMEI / SERIAL (1 MÁY = 1 MÃ) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const code = imeiInput.trim().toUpperCase();
                    if (!code) {
                      if (showAlert) showAlert('Vui lòng tự nhập mã Serial / IMEI cho thiết bị!');
                      return;
                    }
                    const finalSupplier = isCustomerBuyback
                      ? (customerInfo.trim() ? `Mua từ KH: ${customerInfo.trim()}` : 'Thu mua từ khách hàng')
                      : selectedSupplier;
                    onAddImei(e, finalSupplier, code, currentProduct);
                  }}
                  className="space-y-3.5"
                >
                  {/* Chọn Nhà cung cấp / Nguồn nhập máy */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-bold text-slate-700 flex items-center space-x-1">
                        {isCustomerBuyback ? (
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Building2 className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        <span>Nguồn nhập hàng / Nhà cung cấp</span>
                      </label>
                      <span className="text-[11px] text-slate-400">Hãng hoặc Khách hàng</span>
                    </div>
                    <select
                      id="imei-supplier-select"
                      value={selectedSupplier}
                      onChange={(e) => setSelectedSupplier(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
                    >
                      <optgroup label="🏢 Nhà phân phối / Hãng chính thức">
                        {suppliers
                          .filter((s) => !s.id?.includes('KH') && !s.name?.toLowerCase().includes('khách hàng'))
                          .map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name} ({s.id})
                            </option>
                          ))}
                      </optgroup>
                      <optgroup label="👤 Thu mua từ khách hàng">
                        <option value="Thu mua từ khách hàng (Thu cũ đổi mới)">
                          👤 Thu mua từ khách hàng (Mua lại máy cũ / Thu cũ đổi mới)
                        </option>
                      </optgroup>
                    </select>
                  </div>

                  {/* Thông tin khách hàng bán máy nếu chọn mua của khách */}
                  {isCustomerBuyback && (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <label className="font-bold text-emerald-800 flex items-center space-x-1">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Thông tin khách hàng bán máy:</span>
                        </label>
                        <span className="text-[11px] text-emerald-600 font-medium">Thu cũ / Mua lại</span>
                      </div>
                      <input
                        id="imei-customer-input"
                        type="text"
                        value={customerInfo}
                        onChange={(e) => setCustomerInfo(e.target.value)}
                        placeholder="VD: Anh Nam - 0988 123 456 (hoặc mã KH)"
                        className="w-full bg-white border border-emerald-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200"
                      />
                    </div>
                  )}

                  {/* Ô nhập mã Serial / IMEI tương ứng với loại thiết bị */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        {isImeiFormat ? 'Mã IMEI thiết bị (15 chữ số) *' : 'Số Serial thiết bị (S/N trên vỏ / bo mạch) *'}
                      </label>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {isImeiFormat ? `${imeiInput.trim().length}/15 số` : 'Serial 6-25 ký tự'}
                      </span>
                    </div>
                    <input
                      id="imei-input"
                      type="text"
                      required
                      value={imeiInput}
                      onChange={(e) => setImeiInput(e.target.value.replace(/\s+/g, ''))}
                      maxLength={isImeiFormat ? 15 : 25}
                      placeholder={
                        isImeiFormat
                          ? 'Nhập chính xác 15 chữ số IMEI (VD: 356982110482915)'
                          : 'Nhập số Serial (VD: S6B0NF0W123456K)'
                      }
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono text-blue-600 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-semibold tracking-wider"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      * Yêu cầu tự nhập chính xác mã {isImeiFormat ? 'IMEI (15 số)' : 'Serial (S/N)'} của thiết bị.
                    </p>
                  </div>

                  <button
                    id="imei-add-btn"
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-sm transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm thiết bị vào bảng</span>
                  </button>
                </form>
              </>
            )}

            <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 mt-4 leading-relaxed">
              Quy tắc quản lý kho: Mỗi chiếc máy, ổ cứng hay card đồ họa chỉ có đúng 1 mã Serial/IMEI duy nhất. Hệ thống tự động chặn trùng lặp mã.
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: BẢNG DANH SÁCH MÁY ĐÃ NẠP SERIAL/IMEI (7 cols) */}
        <div className="lg:col-span-7">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between h-full">
            <div>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
                    Danh sách thiết bị &amp; Quản lý trạng thái IMEI
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    {Object.entries(groupStats).map(([cat, count]) => {
                      const meta = getCategoryMeta(cat);
                      const Icon = meta.icon;
                      return (
                        <span
                          key={cat}
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border flex items-center space-x-1 ${meta.color}`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>
                            {meta.name}: {count}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
                <span className="bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1.5 rounded-full border border-blue-100">
                  Tổng cộng: {devices.length} chiếc
                </span>
              </div>

              {/* THANH LỌC NHANH THEO TRẠNG THÁI IMEI */}
              <div className="flex flex-wrap items-center gap-2 mb-4 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs font-semibold">
                <span className="text-slate-500 text-[11px] px-1 font-bold">Trạng thái:</span>
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'ALL'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Tất cả ({statusCounts.all})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('Trong kho')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'Trong kho'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50'
                  }`}
                >
                  ● Trong kho ({statusCounts.inStock})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('Chờ duyệt')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'Chờ duyệt'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  ⏳ Chờ duyệt ({statusCounts.pending})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('Đã xuất')}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    statusFilter === 'Đã xuất'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-white text-purple-700 border border-purple-200 hover:bg-purple-50'
                  }`}
                >
                  ✓ Đã xuất ({statusCounts.exported})
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                    <tr>
                      <th className="p-3 w-10">STT</th>
                      <th className="p-3">Hạng mục</th>
                      <th className="p-3">Tên sản phẩm &amp; Model</th>
                      <th className="p-3">Dung lượng</th>
                      <th className="p-3">Nguồn nhập (NCC)</th>
                      <th className="p-3">Mã IMEI / Serial</th>
                      <th className="p-3">Trạng thái IMEI</th>
                      <th className="p-3 text-right">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {displayedDevices.map((d, i) => {
                      const info = getDeviceInfo(d.sku);
                      const meta = getCategoryMeta(info.category);
                      const Icon = meta.icon;
                      const imeiStatus = d.status || 'Trong kho';

                      return (
                        <tr key={d.imei} className="hover:bg-slate-50/80">
                          <td className="p-3 text-xs text-slate-400 font-mono">{i + 1}</td>
                          <td className="p-3">
                            <span
                              className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.color}`}
                            >
                              <Icon className="w-3 h-3" />
                              <span>{meta.name}</span>
                            </span>
                          </td>
                          <td className="p-3">
                            <p className="font-bold text-slate-800 text-xs">{info.model || info.name}</p>
                            <div className="flex items-center space-x-1.5 mt-0.5 text-[11px] text-slate-500">
                              <span
                                className="w-2 h-2 rounded-full border border-slate-300"
                                style={{ backgroundColor: info.colorHex || '#94a3b8' }}
                              />
                              <span className="truncate max-w-[120px]">{info.color || 'Mặc định'}</span>
                              <span>•</span>
                              <span className="font-mono text-slate-400">{d.sku}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-md text-xs border border-blue-100">
                              {info.storage || 'Tiêu chuẩn'}
                            </span>
                          </td>
                          <td className="p-3">
                            {d.supplier?.toLowerCase().includes('khách hàng') || d.supplier?.toLowerCase().includes('kh:') ? (
                              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="truncate max-w-[130px]">{d.supplier}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200">
                                <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                <span className="truncate max-w-[130px]">{d.supplier || 'Apple Việt Nam'}</span>
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-mono font-bold text-xs text-blue-600 tracking-wider">
                            {d.imei}
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                imeiStatus === 'Trong kho'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : imeiStatus === 'Chờ duyệt'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : imeiStatus === 'Đã xuất'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {imeiStatus === 'Trong kho' && <span>● Trong kho</span>}
                              {imeiStatus === 'Chờ duyệt' && <span>⏳ Chờ duyệt</span>}
                              {imeiStatus === 'Đã xuất' && <span>✓ Đã xuất</span>}
                              {imeiStatus === 'Từ chối duyệt' && <span>✕ Từ chối</span>}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => onRemoveImei(d.imei)}
                              title="Xóa thiết bị khỏi danh sách"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {displayedDevices.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">
                          {statusFilter === 'ALL'
                            ? 'Chưa có thiết bị nào trong phiếu. Hãy chọn danh mục và nạp mã ở cột bên trái.'
                            : `Không có thiết bị nào có trạng thái "${statusFilter}".`}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {devices.length > 0 && (
              <div className="border-t border-slate-100 pt-4 mt-6 flex justify-between items-center text-xs text-slate-500">
                <span>
                  Đã kiểm tra <b>{devices.length}</b> mã IMEI / Serial hợp lệ, không có mã trùng.
                </span>
                <span className="font-semibold text-emerald-600 flex items-center">
                  <Check className="w-3.5 h-3.5 mr-1" /> Sẵn sàng lập phiếu
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
