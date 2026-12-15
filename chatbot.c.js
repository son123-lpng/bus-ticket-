// Chatbot 
const replies = [
  {
    keys: ['xin chao', 'hello', 'hi', 'chào'],
    answer: 'Xin chào! Mình là trợ lý ảo của BusTicket. Bạn cần tìm chuyến, tra cứu vé hay hỏi chính sách gì ạ?'
  },
  {
    keys: ['tim chuyen', 'tìm chuyến', 'dat ve', 'đặt vé', 've xe'],
    answer: 'Bạn vào mục "Tìm chuyến" trên menu, chọn điểm đi - điểm đến - ngày rồi tìm nhé. Hoặc nói mình điểm đi và đến để mình gợi ý.'
  },
  {
    keys: ['huy ve', 'hủy vé', 'doi ve', 'đổi vé'],
    answer: 'Bạn có thể hủy vé trước 24 giờ khởi hành để được hoàn 100%. Sau thời gian này phí hủy là 30%. Vào "Tra cứu vé" để xem chi tiết.'
  },
  {
    keys: ['gia ve', 'giá vé', 'bao nhieu', 'bao nhiêu'],
    answer: 'Giá vé phụ thuộc tuyến và loại xe. Ví dụ SG-Đà Nẵng khoảng 450k, SG-Nha Trang 280k, SG-Cần Thơ 120k. Bạn tìm chuyến cụ thể để xem giá chính xác.'
  },
  {
    keys: ['thanh toan', 'thanh toán', 'tra tien'],
    answer: 'Hiện tại hệ thống hỗ trợ thanh toán giả lập (demo). Sau khi chọn ghế và điền thông tin, bạn bấm xác nhận thanh toán là xong.'
  },
  {
    keys: ['hotline', 'lien he', 'liên hệ', 'so dien thoai'],
    answer: 'Hotline hỗ trợ: 1900 1234 (8h-22h hàng ngày). Hoặc email: support@busticket.vn'
  },
  {
    keys: ['cam on', 'cảm ơn', 'thanks'],
    answer: 'Không có gì ạ! Chúc bạn có chuyến đi vui vẻ.'
  }
];

const ChatbotController = {
  // API trả lời
  reply(req, res) {
    const msg = (req.body.message || '').toLowerCase().trim();
    if (!msg) {
      return res.json({ answer: 'Bạn hỏi gì mình đi ạ?' });
    }

    for (const item of replies) {
      for (const key of item.keys) {
        if (msg.includes(key)) {
          return res.json({ answer: item.answer });
        }
      }
    }

    res.json({
      answer: 'Mình chưa hiểu rõ câu hỏi. Bạn có thể hỏi về: tìm chuyến, giá vé, hủy vé, thanh toán hoặc hotline nhé.'
    });
  }
};

export default ChatbotController;
