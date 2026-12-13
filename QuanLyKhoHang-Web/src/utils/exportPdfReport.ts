import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import dejaVuRegularUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url';
import dejaVuBoldUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url';

export interface NxtPdfReportRow {
  sku: string;
  name: string;
  category: string;
  beginningStock: number;
  openingValue?: number;
  importedQty: number;
  receivedValue?: number;
  exportedQty: number;
  issuedUnitCost: number;
  issuedValue: number;
  endingStock: number;
  unitPrice: number;
  totalValue: number;
}

export interface NxtPdfReportInput {
  month: number;
  year: number;
  isPeriodLocked: boolean;
  valuationMethodLabel?: string;
  totalBeginningStock: number;
  totalOpeningValue?: number;
  totalImported: number;
  totalReceivedValue?: number;
  totalExported: number;
  totalIssuedValue: number;
  totalEndingStock: number;
  totalValuation: number;
  ticketsCount: number;
  importTicketsCount: number;
  exportTicketsCount: number;
  rows: NxtPdfReportRow[];
}

let cachedFonts: { regular: string; bold: string } | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function loadDejaVuFonts(): Promise<{ regular: string; bold: string }> {
  if (cachedFonts) return cachedFonts;

  const [regRes, boldRes] = await Promise.all([
    fetch(dejaVuRegularUrl),
    fetch(dejaVuBoldUrl),
  ]);

  if (!regRes.ok || !boldRes.ok) {
    throw new Error('Không thể tải font Unicode để xuất file PDF.');
  }

  const [regBuf, boldBuf] = await Promise.all([
    regRes.arrayBuffer(),
    boldRes.arrayBuffer(),
  ]);

  cachedFonts = {
    regular: arrayBufferToBase64(regBuf),
    bold: arrayBufferToBase64(boldBuf),
  };
  return cachedFonts;
}

function formatVnd(value: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(value || 0))} đ`;
}

export async function exportNxtReportPdf(input: NxtPdfReportInput): Promise<string> {
  const { regular, bold } = await loadDejaVuFonts();
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.addFileToVFS('DejaVuSans.ttf', regular);
  doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
  doc.addFileToVFS('DejaVuSans-Bold.ttf', bold);
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 10;

  // Header
  doc.setFont('DejaVuSans', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('TECHWMS PRO • HỆ THỐNG QUẢN LÝ KHO HÀNG THÔNG MINH', marginX, 12);

  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(`BÁO CÁO NHẬP - XUẤT - TỒN (NXT) THÁNG ${input.month}/${input.year}`, marginX, 19);

  doc.setFont('DejaVuSans', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const statusText = input.isPeriodLocked ? 'ĐÃ KHÓA SỔ KẾ TOÁN' : 'KỲ ĐANG MỞ';
  const methodLabel = input.valuationMethodLabel || 'Bình quân gia quyền cuối kỳ';
  doc.text(
    `Trạng thái: ${statusText}   |   Giá xuất: ${methodLabel}   |   Phiếu đã duyệt: ${input.ticketsCount} (${input.importTicketsCount} nhập, ${input.exportTicketsCount} xuất)`,
    marginX,
    24.5
  );

  doc.text(`Ngày xuất: ${new Date().toLocaleString('vi-VN')}`, pageWidth - marginX, 12, { align: 'right' });
  doc.text(`Tổng mặt hàng: ${input.rows.length}`, pageWidth - marginX, 17, { align: 'right' });

  // Divider line
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.5);
  doc.line(marginX, 27.5, pageWidth - marginX, 27.5);

  // 4 Summary KPI Boxes
  const boxGap = 4;
  const boxWidth = (pageWidth - marginX * 2 - boxGap * 3) / 4;
  const boxY = 30.5;
  const boxH = 17;

  const summaryBoxes = [
    {
      label: `TỒN ĐẦU KỲ (01/${input.month < 10 ? `0${input.month}` : input.month})`,
      value: `${input.totalBeginningStock} máy`,
      subValue: input.totalOpeningValue != null ? formatVnd(input.totalOpeningValue) : '',
      bg: [248, 250, 252] as [number, number, number],
      border: [203, 213, 225] as [number, number, number],
      color: [30, 41, 59] as [number, number, number],
    },
    {
      label: `TỔNG NHẬP (THÁNG ${input.month})`,
      value: `+${input.totalImported} máy`,
      subValue: input.totalReceivedValue != null ? formatVnd(input.totalReceivedValue) : '',
      bg: [236, 253, 245] as [number, number, number],
      border: [167, 243, 208] as [number, number, number],
      color: [4, 120, 87] as [number, number, number],
    },
    {
      label: `TỔNG XUẤT & GIÁ VỐN (T${input.month})`,
      value: `-${input.totalExported} máy`,
      subValue: formatVnd(input.totalIssuedValue),
      bg: [255, 251, 235] as [number, number, number],
      border: [253, 230, 138] as [number, number, number],
      color: [180, 83, 9] as [number, number, number],
    },
    {
      label: `TỒN CUỐI (CUỐI T${input.month})`,
      value: `${input.totalEndingStock} máy`,
      subValue: formatVnd(input.totalValuation),
      bg: [239, 246, 255] as [number, number, number],
      border: [191, 219, 254] as [number, number, number],
      color: [29, 78, 216] as [number, number, number],
    },
  ];

  summaryBoxes.forEach((box, i) => {
    const x = marginX + i * (boxWidth + boxGap);
    doc.setFillColor(...box.bg);
    doc.setDrawColor(...box.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, boxY, boxWidth, boxH, 2, 2, 'FD');

    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(box.label, x + 3, boxY + 4.8);

    doc.setFontSize(9.5);
    doc.setTextColor(...box.color);
    doc.text(box.value, x + 3, boxY + 10.2);

    if (box.subValue) {
      doc.setFont('DejaVuSans', 'normal');
      doc.setFontSize(7.5);
      doc.text(box.subValue, x + 3, boxY + 14.8);
    }
  });

  // Table
  const tableRows = input.rows.map((r, idx) => [
    String(idx + 1),
    r.sku,
    r.name,
    r.category || 'Mặc định',
    String(r.beginningStock),
    r.importedQty > 0 ? `+${r.importedQty}` : '0',
    r.exportedQty > 0 ? `-${r.exportedQty}` : '0',
    `${formatVnd(r.issuedUnitCost || r.unitPrice)}\nTổng: ${formatVnd(r.issuedValue)}`,
    String(r.endingStock),
    formatVnd(r.totalValue),
  ]);

  autoTable(doc, {
    startY: boxY + boxH + 4,
    margin: { left: marginX, right: marginX, bottom: 14 },
    styles: {
      font: 'DejaVuSans',
      fontStyle: 'normal',
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      font: 'DejaVuSans',
      fontStyle: 'bold',
      fontSize: 7.5,
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      halign: 'center',
      valign: 'middle',
    },
    footStyles: {
      font: 'DejaVuSans',
      fontStyle: 'bold',
      fontSize: 7.8,
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'left', cellWidth: 25 },
      2: { halign: 'left', cellWidth: 'auto' },
      3: { halign: 'left', cellWidth: 28 },
      4: { halign: 'center', cellWidth: 17 },
      5: { halign: 'center', cellWidth: 16, textColor: [4, 120, 87] },
      6: { halign: 'center', cellWidth: 16, textColor: [180, 83, 9] },
      7: { halign: 'right', cellWidth: 38, textColor: [180, 83, 9], fontStyle: 'bold' },
      8: { halign: 'center', cellWidth: 17, textColor: [29, 78, 216], fontStyle: 'bold' },
      9: { halign: 'right', cellWidth: 32, fontStyle: 'bold' },
    },
    head: [
      [
        'STT',
        'Mã SKU',
        'Tên sản phẩm',
        'Danh mục',
        `Tồn đầu (T${input.month})`,
        'Nhập',
        'Xuất',
        'Giá trị xuất Bình quân',
        `Tồn cuối (T${input.month})`,
        'GT tồn cuối',
      ],
    ],
    body: tableRows,
    foot: [
      [
        { content: `TỔNG CỘNG TOÀN KHO (THÁNG ${input.month}/${input.year})`, colSpan: 4, styles: { halign: 'right' } },
        { content: String(input.totalBeginningStock), styles: { halign: 'center' } },
        { content: `+${input.totalImported}`, styles: { halign: 'center', textColor: [4, 120, 87] } },
        { content: `-${input.totalExported}`, styles: { halign: 'center', textColor: [180, 83, 9] } },
        { content: formatVnd(input.totalIssuedValue), styles: { halign: 'right', textColor: [180, 83, 9] } },
        { content: String(input.totalEndingStock), styles: { halign: 'center', textColor: [29, 78, 216] } },
        { content: formatVnd(input.totalValuation), styles: { halign: 'right', textColor: [29, 78, 216] } },
      ],
    ],
    showFoot: 'lastPage',
  });

  // Formula note & signature section
  const lastY = (doc as any).lastAutoTable?.finalY ?? 150;
  let sigY = lastY + 7;
  if (sigY + 26 > pageHeight - 12) {
    doc.addPage();
    sigY = 18;
  }

  doc.setFont('DejaVuSans', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `* Công thức kế toán: Tồn cuối kỳ = Tồn đầu kỳ + Nhập trong kỳ - Xuất trong kỳ (Tháng ${input.month}/${input.year}).`,
    marginX,
    sigY
  );

  const signLabels = ['Người lập biểu', 'Thủ kho', 'Quản lý kho'];
  const colW = (pageWidth - marginX * 2) / 3;
  signLabels.forEach((label, idx) => {
    const cx = marginX + colW * idx + colW / 2;
    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(label.toUpperCase(), cx, sigY + 9, { align: 'center' });
    doc.setFont('DejaVuSans', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('(Ký, ghi rõ họ tên)', cx, sigY + 13.5, { align: 'center' });
  });

  // Page numbering footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('DejaVuSans', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `TechWMS Pro • Bao_Cao_NXT_Thang_${input.month}_${input.year}.pdf`,
      marginX,
      pageHeight - 6
    );
    doc.text(`Trang ${p} / ${totalPages}`, pageWidth - marginX, pageHeight - 6, { align: 'right' });
  }

  const fileName = `Bao_Cao_NXT_Thang_${input.month}_${input.year}.pdf`;
  doc.save(fileName);
  return fileName;
}
