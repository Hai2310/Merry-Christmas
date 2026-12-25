// ✏️ CHỈ CẦN SỬA FILE NÀY là thành quà của riêng hai bạn.
// Ảnh: bỏ vào thư mục src/photos/ (jpg, png, webp) — tự nhận, không cần khai báo.
// Nhạc: bỏ 1 file .mp3 vào src/music/ — nếu không có, web tự chơi nhạc hộp Giáng sinh.
export const CONFIG = {
  herName: 'Bé Iu',            // tên cô ấy (hạt sáng sẽ ghép thành tên này)
  myName: 'Minh Hải',

  intro: {
    title: 'Có một món quà dành cho',   // tên cô ấy hiện ngay bên dưới
    button: 'Mở quà 🎁',
    hint: 'Bật loa lên nhé ♫',
  },

  // Lời dẫn trong đường hầm ánh sao (mỗi dòng hiện lần lượt)
  tunnelLines: [
    'Giữa hàng triệu ánh đèn mùa đông…',
    '…anh chỉ muốn đi tìm một người.',
    'Người làm cho mọi ngày lạnh trở nên ấm,',
    'người anh muốn đón Giáng sinh cùng,',
    'năm nay, và thật nhiều năm nữa.',
  ],

  globeTitle: 'Merry Christmas',
  globePlate: 'Minh Hải ❤ Thu Huyền',

  // Ghi chú cho từng ảnh, theo tên file. Ví dụ: '01.jpg': 'Ngày đầu gặp nhau'
  captions: {},
  // Ghi chú dùng lần lượt cho ảnh chưa đặt ghi chú riêng
  defaultCaptions: ['Kỷ niệm của mình', 'Thương bé iu', 'Ngày thật vui', 'Mãi bên nhau', 'Nụ cười của bé iu'],

  letter: {
    title: 'Gửi Thu Huyền, bé iu của anh,',
    body: [
      'Giáng sinh này anh không biết gói gì cho đủ, nên anh gói cả một bầu trời nhỏ gửi bé iu.',
      'Cảm ơn bé iu vì đã ở đây, vì những lần cười, những lần dỗi, và cả những lần im lặng ngồi cạnh nhau.',
      'Đôi khi anh bé ngủ không dậy được, làm bé iu kêu anh cáu rất nhiều. Mong bé iu có thể thông cảm, và có thể yêu anh nhiều hơn nhé.',
      'Mong bé iu luôn ấm, luôn vui, và luôn biết rằng có một người thương bé iu rất nhiều.',
    ],
    sign: 'Yêu bé iu, Minh Hải ❤',
  },

  voucher: {
    title: 'Vé hẹn hò Giáng sinh',
    lines: ['Một buổi tối dạo phố ngắm đèn', 'Cacao nóng & bánh ngọt bé iu thích', 'Và một cái ôm không giới hạn thời gian'],
    when: 'Minh Hải & Thu Huyền · 24.12 — 19:00',
  },
};
