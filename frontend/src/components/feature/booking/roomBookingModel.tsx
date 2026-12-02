import { useState, useContext } from 'react'
import { toast } from 'react-toastify'
import { RoomContext } from '../../../context'
import type { RoomType } from '../../../types/room.type'
import { useNavigate } from 'react-router-dom'
interface BookingModalProps {
  hotel: RoomType
  onClose: () => void
}

const BookingModal: React.FC<BookingModalProps> = ({ hotel, onClose }) => {
  const [checkInDate, setCheckInDate] = useState('')
  const [checkOutDate, setCheckOutDate] = useState('')
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [guests, setGuests] = useState(1)
  const today = new Date().toISOString().split('T')[0]
  const navigate = useNavigate()
  const { addToBookingCart } = useContext(RoomContext)

  const handleConfirmBooking = () => {
    // Kiểm tra phòng
    if (!hotel?._id) {
      toast.error('Không tìm thấy thông tin phòng.')
      return
    }

    // Chuẩn hóa dữ liệu
    const bookingInfo = {
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim(),
      guestPhone: guestPhone.trim(),
      checkInDate,
      checkOutDate,
      guests
    }
    console.log('BOOKING MODAL DATA:', bookingInfo)
    // Kiểm tra thông tin khách hàng
    if (!bookingInfo.guestName || !bookingInfo.guestEmail || !bookingInfo.guestPhone) {
      toast.error('Vui lòng nhập đầy đủ họ tên, email và số điện thoại.')
      return
    }

    // Kiểm tra email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(bookingInfo.guestEmail)) {
      toast.error('Email không hợp lệ.')
      return
    }

    // Kiểm tra ngày
    if (!checkInDate || !checkOutDate || checkOutDate <= checkInDate) {
      toast.error('Ngày trả phòng phải sau ngày nhận phòng.')
      return
    }

    // Kiểm tra số khách
    if (!Number.isInteger(guests) || guests < 1) {
      toast.error('Số khách phải lớn hơn hoặc bằng 1.')
      return
    }

    // Chuyển dữ liệu sang CheckoutPage
    navigate(`/checkout/${hotel._id}`, {
      state: bookingInfo
    })

    addToBookingCart(hotel._id)
    onClose()
  }

  return (
    <div
      className="
        fixed inset-0 z-50 flex items-center justify-center 
        bg-black/50
      "
      role="dialog"
      aria-modal="true"
      aria-label={`Đặt phòng ${hotel?.roomType ?? ''}`}
    >
      <div
        className="
          w-full max-w-md  max-h-[90vh] overflow-y-auto
          rounded-2xl bg-white p-6 shadow-xl 
          animate-[fadeIn_0.3s_ease-in-out]
        "
      >
        {/* title */}
        <h2 className="text-xl sm:text-2xl font-bold text-center mb-4">Đặt phòng: {hotel?.roomType}</h2>
        <div className="mb-4">
          <label className=" block font-medium mb-1">Họ và tên</label>
          <input
            type="text"
            value={guestName}
            onChange={e => setGuestName(e.target.value)}
            placeholder="Nhập họ và tên"
            required
            className="w-full rounded-lg border px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
          />
        </div>
        <div className="mb-4">
          <label className=" block font-medium mb-1">Email</label>
          <input
            type="email"
            value={guestEmail}
            onChange={e => setGuestEmail(e.target.value)}
            placeholder="example@gmail.com"
            required
            className="w-full rounded-lg border px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
          />
        </div>
        <div className="mb-4">
          <label className=" block font-medium mb-1">Phone</label>
          <input
            type="tel"
            value={guestPhone}
            onChange={e => setGuestPhone(e.target.value)}
            placeholder="0912345678"
            required
            className="w-full rounded-lg border px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none"
          />
        </div>
        {/* check-in */}
        <div className="mb-4">
          <label className="block font-medium mb-1">Ngày nhận phòng</label>
          <input
            type="date"
            value={checkInDate}
            min={today} // Điều kiện chỉ chọn ngày từ hôm nay trở đi
            onChange={e => {
              setCheckInDate(e.target.value)
              setCheckOutDate('') // Reset ngày trả phòng khi ngày nhận phòng thay đổi
            }}
            className="
              w-full rounded-lg border px-3 py-2 
              focus:ring-2 focus:ring-blue-400 outline-none
            "
          />
        </div>
        {/* check-out */}
        <div className="mb-4">
          <label className=" block font-medium mb-1">Ngày trả phòng</label>
          <input
            type="date"
            value={checkOutDate}
            min={checkInDate || today} // Ngày trả phòng phải sau ngày nhận phòng
            onChange={e => setCheckOutDate(e.target.value)}
            className="
              w-full rounded-lg border px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none
            "
          />
        </div>

        <div className="mb-6">
          <label className="block font-medium mb-1">Số khách</label>
          <input
            type="number"
            min="1"
            value={guests}
            onChange={e => setGuests(Number(e.target.value))}
            className="
              w-full max-w-[120px] rounded-lg  border px-3 py-2 focus:ring-2 focus:ring-blue-400 outline-none
            "
          />
        </div>
        {/* button */}
        <div className="flex gap-3">
          <button
            onClick={handleConfirmBooking}
            className="
              flex-1 bg-green-600 text-white py-3 rounded-xl transition hover:bg-green-700 active:scale-95
            "
          >
            Xác nhận
          </button>

          <button
            onClick={onClose}
            className="
              flex-1 bg-red-500 text-white py-3 rounded-xl transition hover:bg-red-700 active-scale-95
            "
          >
            Huỷ
          </button>
        </div>
      </div>
    </div>
  )
}

export default BookingModal
