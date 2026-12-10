# Lãi Suất — Ứng dụng PWA Tính Dư Nợ & Lãi Suất

Ứng dụng Progressive Web App (PWA) tính toán **dư nợ**, **lãi suất**, và **số tiền trả hàng tháng** theo **Dư nợ giảm dần** (Gốc đều hàng tháng / Trả góp đều EMI) hoặc **Dư nợ gốc**, với giao diện **Liquid Glass UI** (`bilalgursen/liquid-glass`).

## Tính năng chính

- **Hai phương thức tính lãi:** Dư nợ giảm dần (Gốc đều & EMI) và Dư nợ gốc (lãi phẳng), kèm so sánh chênh lệch tiền lãi trực tiếp.
- **3 cột lãi suất đồng bộ 2 chiều:**
  - `Lãi suất cố định (%/năm)`
  - `Lãi suất được ưu đãi (%/năm)`
  - `Lãi suất mình phải trả (%/năm)` (`Cố định − Ưu đãi = Phải trả`)
  - Hỗ trợ áp dụng ưu đãi toàn kỳ hoặc giới hạn theo số tháng ưu đãi.
- **Lịch trả nợ & Biểu đồ:** Xem chi tiết theo từng tháng hoặc tổng hợp theo năm, biểu đồ tương tác Gốc / Lãi / Dư nợ còn lại, xuất file CSV (UTF-8 BOM cho Excel).
- **PWA hoạt động ngoại tuyến:** Cài đặt lên màn hình chính (iOS, Android, Desktop), tự lưu thông số và danh sách phương án vay trong `localStorage`.

## Triển khai

Ứng dụng tự động build và deploy lên **GitHub Pages** khi push lên nhánh `main` qua workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

- Live URL: https://minhthuc10.github.io/lai-suat/

## Chạy cục bộ

```bash
npm install
npm run dev
```

Build production:

```bash
npm run build
npm run preview
```
