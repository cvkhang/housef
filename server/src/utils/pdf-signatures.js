const signatureColumn = (role, fullName) => ({
  stack: [
    { text: role, bold: true },
    { text: '(Ký, ghi rõ họ tên)', italics: true, fontSize: 9 },
    { text: fullName ?? '', margin: [0, 56, 0, 0] },
  ],
  alignment: 'center',
})

/** Phần ký hai bên ở cuối phiếu phát sinh và biên bản nghiệm thu. */
export const signatureBlock = (customerName, builderName) => ({
  columns: [
    signatureColumn('ĐẠI DIỆN KHÁCH HÀNG', customerName),
    signatureColumn('ĐẠI DIỆN BÊN THI CÔNG', builderName),
  ],
  margin: [0, 24, 0, 0],
  unbreakable: true,
})
