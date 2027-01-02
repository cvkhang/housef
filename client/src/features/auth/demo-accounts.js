// Tài khoản của dữ liệu mô phỏng, cố ý công khai để người xem đồ án tự đăng nhập theo vai trò.
// Script server/scripts/demo.js tạo đúng các tài khoản này khi dựng lại dữ liệu demo.
// Không thêm tài khoản quản trị hay tài khoản của người dùng thật: file này nằm trong bản build công khai.
export const DEMO_ACCOUNTS = [
  { role: 'Ban giám đốc', email: 'giam-doc@demo.housef.test', password: 'gJIVBk6SIGzkBDr53QqbE8oHmTI' },
  { role: 'Trưởng dự án', email: 'truong-du-an@demo.housef.test', password: 'Xvbw22HX-geuaIfvMNz_OLLxi0w' },
  { role: 'Phó dự án', email: 'pho-du-an@demo.housef.test', password: 'tZZBleA_bBxxFV1RfsF6lbxP4Jc' },
  { role: 'Thợ thi công', email: 'tho@demo.housef.test', password: 'wYMI5if9cVxmMzTNw6V0u2fRuZ8' },
  { role: 'Thiết kế', email: 'thiet-ke@demo.housef.test', password: 'wVLwt2zxs5BcP1QG2-_DlYNjlX8' },
  { role: 'Khách hàng, nhà đang thi công', email: 'khach@demo.housef.test', password: '2Cwpjg95YjJ9_-9XKycjT5afaqE' },
  { role: 'Khách hàng, nhà đã bàn giao', email: 'khach-bao-hanh@demo.housef.test', password: 'jHvXhA5ywnbLftDNfxezBuYbgyo' },
];
