import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import CustomerRoomInventory from "../components/CustomerRoomInventory";
import formatCurrency from "../utils/formatCurrency";
import { useCustomerLanguage } from "../context/CustomerLanguageContext";
import useCatalog from "../hooks/useCatalog";



const translateType = (type, isVI) => {
  if (!isVI) return type;

  const types = {
    Villa: "Biệt thự",
    Room: "Phòng nghỉ",
    Suite: "Phòng Suite",
    Residence: "Khu lưu trú",
  };

  return types[type] || type;
};


const translateDescription = (description, isVI) => {
  if (!isVI) return description;

  const descriptions = {
    "An exclusive villa experience with privacy and refined resort comfort.":
      "Trải nghiệm biệt thự riêng tư với không gian nghỉ dưỡng tiện nghi và tinh tế.",
    "A comfortable accommodation designed for a relaxing resort stay.":
      "Không gian lưu trú thoải mái, phù hợp cho kỳ nghỉ thư giãn tại khu nghỉ dưỡng.",
    "A refined suite experience surrounded by the resort landscape.":
      "Trải nghiệm phòng Suite sang trọng giữa khung cảnh thiên nhiên của khu nghỉ dưỡng.",
    "A private residence offering an elevated accommodation experience.":
      "Không gian lưu trú riêng tư mang đến trải nghiệm nghỉ dưỡng cao cấp.",
  };

  return descriptions[description] || description;
};

function CustomerHotel() {
  const { items: rooms, status } = useCatalog("rooms");
  const location = useLocation();
  const selectedCategoryCode = new URLSearchParams(location.search).get("roomType");
  const selectedCategory = rooms.find((room) => room.code === selectedCategoryCode);
  const selectedRoomCode = selectedCategory?.code;
  const { language } = useCustomerLanguage();
  const isVI = language === "vi";

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All types");
  const inventoryRef = useRef(null);

  const scrollToInventory = () => {
    inventoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  useEffect(() => {
    if (!selectedRoomCode) return;
    const frame = requestAnimationFrame(() => inventoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [selectedRoomCode]);

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLowerCase();

    return rooms.filter((room) => {
      const matchesSearch =
        !query ||
        [room.name, room.nameVI, room.type, room.area].some((value) =>
          String(value ?? "").toLowerCase().includes(query)
        );

      const matchesType =
        typeFilter === "All types" || room.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [rooms, search, typeFilter]);

  const roomTypes = ["Villa", "Suite", "Residence", "Room"];

  return (
    <CustomerLayout
      title="Hotel & Resort"
      subtitle="Explore accommodations and find your perfect stay."
    >
      <div className="space-y-6">
        {/* Introduction */}
        <section className="flex flex-wrap items-end justify-between gap-5 border border-[#1B2B21]/10 bg-[#FBFAF6] p-6 md:p-8">
          <div>
            <p className="text-[9px] uppercase tracking-[0.24em] text-[#9A8060]">
              {isVI ? "Trải nghiệm lưu trú" : "Accommodation experience"}
            </p>

            <h2 className="mt-2 font-display text-2xl text-[#1B2B21] md:text-3xl">
              {isVI ? "Khám phá nơi lưu trú" : "Discover Your Stay"}
            </h2>

            <p className="mt-2 max-w-xl text-xs leading-6 text-[#777B73]">
              {isVI
                ? "Khám phá các lựa chọn lưu trú tại Franci.T Hills và tìm không gian phù hợp cho kỳ nghỉ của bạn."
                : "Explore the accommodation collections at Franci.T Hills and find a space that suits your stay."}
            </p>
          </div>

          <div className="border border-[#1B2B21]/10 px-4 py-3">
            <p className="text-[9px] uppercase tracking-[0.15em] text-[#777B73]">
              {isVI ? "Loại hình lưu trú" : "Accommodation types"}
            </p>
            <p className="mt-1 font-display text-2xl text-[#1B2B21]">
              {status === "ready" ? rooms.length : "—"}
            </p>
          </div>
        </section>

        {status === "ready" && rooms.length > 0 && (
          <nav aria-label={isVI ? "Chọn hạng phòng" : "Choose a room category"} className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5 md:p-6">
            <p className="mb-4 text-[9px] uppercase tracking-[0.2em] text-[#9A8060]">
              {isVI ? "Chọn hạng phòng để xem các phòng thuộc hạng" : "Choose a category to see its rooms"}
            </p>
            <div className="flex flex-wrap gap-2">
              {rooms.map((room) => (
                <Link
                  key={room.id}
                  to={`/account/hotel?roomType=${encodeURIComponent(room.code)}`}
                  onClick={selectedCategoryCode === room.code ? scrollToInventory : undefined}
                  aria-current={selectedCategoryCode === room.code ? "page" : undefined}
                  className={`border px-4 py-3 text-xs transition ${selectedCategoryCode === room.code ? "border-[#1B2B21] bg-[#1B2B21] !text-white" : "border-[#1B2B21]/20 text-[#1B2B21] hover:border-[#A18456] hover:bg-[#F3F0E8]"}`}
                >
                  {isVI ? room.nameVI || room.name : room.name}
                </Link>
              ))}
            </div>
          </nav>
        )}

        {selectedCategory && <div ref={inventoryRef} className="scroll-mt-28"><CustomerRoomInventory key={selectedCategory.code} category={selectedCategory} isVI={isVI} /></div>}

        {/* Search and filter */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6] p-5">
          <div className="mb-4">
            <h2 className="font-display text-xl text-[#1B2B21]">
              {isVI ? "Tìm nơi lưu trú" : "Find Your Accommodation"}
            </h2>
            <p className="mt-1 text-[11px] text-[#777B73]">
              {isVI
                ? "Tìm kiếm và lọc các loại hình lưu trú."
                : "Search and filter the available accommodation collections."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="relative">
              <span className="sr-only">
                {isVI ? "Tìm kiếm nơi lưu trú" : "Search accommodation"}
              </span>
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#777B73]">
                search
              </span>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  isVI
                    ? "Tìm kiếm nơi lưu trú hoặc khu vực..."
                    : "Search accommodation or area..."
                }
                className="w-full border border-[#1B2B21]/15 bg-white py-3 pl-10 pr-3 text-xs outline-none focus:border-[#1B2B21]/50"
              />
            </label>

            <label>
              <span className="sr-only">
                {isVI ? "Lọc loại hình lưu trú" : "Filter accommodation type"}
              </span>
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="w-full border border-[#1B2B21]/15 bg-white px-3 py-3 text-xs text-[#555B54] outline-none focus:border-[#1B2B21]/50"
              >
                <option value="All types">
                  {isVI ? "Tất cả loại hình" : "All types"}
                </option>
                {roomTypes.map((type) => (
                  <option key={type} value={type}>
                    {translateType(type, isVI)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* Accommodation directory */}
        <section className="border border-[#1B2B21]/10 bg-[#FBFAF6]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B2B21]/10 px-5 py-5">
            <div>
              <h2 className="font-display text-xl text-[#1B2B21] md:text-2xl">
                {isVI ? "Danh sách lưu trú" : "Accommodation Collection"}
              </h2>
              <p className="mt-1 text-[11px] text-[#777B73]">
                {isVI
                  ? "Khám phá các loại phòng và thông tin lưu trú."
                  : "Explore room types and accommodation details."}
              </p>
            </div>

            <span className="text-[10px] text-[#777B73]">
              {filteredRooms.length}{" "}
              {isVI ? "lựa chọn được hiển thị" : "options shown"}
            </span>
          </div>

          <div className="grid gap-4 p-5 md:grid-cols-2">
            {filteredRooms.map((room) => (
              <article
                key={room.id}
                className={`flex flex-col border bg-white transition hover:border-[#9A8060]/50 ${selectedCategoryCode === room.code ? "border-[#A18456]" : "border-[#1B2B21]/10"}`}
              >
                <Link to={`/account/hotel?roomType=${encodeURIComponent(room.code)}`} onClick={selectedCategoryCode === room.code ? scrollToInventory : undefined} className="block h-48 overflow-hidden bg-[#F3F0E8]">
                  <img
                    src={room.image}
                    alt={isVI ? room.nameVI || room.name : room.name}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[9px] uppercase tracking-[0.17em] text-[#9A8060]">
                      {translateType(room.type, isVI)}
                    </span>

                    <span className="border border-[#1B2B21]/10 px-2 py-1 text-[9px] text-[#777B73]">
                      {isVI ? "Yêu cầu đặt chỗ" : "Request only"}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-xl text-[#1B2B21]">
                    <Link to={`/account/hotel?roomType=${encodeURIComponent(room.code)}`} onClick={selectedCategoryCode === room.code ? scrollToInventory : undefined} className="transition hover:text-[#9A8060]">{isVI ? room.nameVI || room.name : room.name}</Link>
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-[#777B73]">
                    {isVI ? room.descriptionVI || translateDescription(room.description, true) : room.description}
                  </p>

                  <p className="mt-4 text-[10px] text-[#777B73]">
                    {isVI ? "Khu vực" : "Area"}: {room.area}
                  </p>

                  <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#1B2B21]/10 pt-4">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.12em] text-[#777B73]">
                        {isVI ? "Giá từ" : "Starting from"}
                      </p>
                      <p className="mt-1 font-display text-xl text-[#1B2B21]">
                        {formatCurrency(room.rateAmount, room.rateCurrency) || (isVI ? "Liên hệ để xác nhận" : "Confirmed on request")}
                      </p>
                      <p className="text-[9px] text-[#777B73]">
                        {formatCurrency(room.rateAmount, room.rateCurrency)
                          ? (isVI ? "Mỗi đêm · giá tham khảo" : "Per night · guide price")
                          : (isVI ? "Giá chưa cấu hình" : "Rate not configured")}
                      </p>
                    </div>

                    <Link
                      to={`/account/hotel?roomType=${encodeURIComponent(room.code)}`}
                      onClick={selectedCategoryCode === room.code ? scrollToInventory : undefined}
                      className="border border-[#1B2B21] bg-[#1B2B21] px-4 py-3 text-[9px] uppercase tracking-[0.12em] !text-white transition hover:bg-[#304735]"
                    >
                      {isVI ? "Xem chi tiết" : "View details"}
                    </Link>
                  </div>
                </div>
              </article>
            ))}

            {filteredRooms.length === 0 && (
              <div className="col-span-full px-5 py-12 text-center text-xs text-[#777B73]">
                  {status === "error" ? (isVI ? "Không tải được danh mục phòng." : "Could not load rooms.") : status === "loading" ? (isVI ? "Đang tải phòng…" : "Loading rooms…") : isVI ? "Không tìm thấy nơi lưu trú phù hợp với tìm kiếm của bạn." : "No accommodation matches your search."}
              </div>
            )}
          </div>
        </section>

        {/* Booking information */}
        <section className="flex flex-col justify-between gap-5 bg-[#1B2B21] p-6 text-white md:flex-row md:items-center md:p-8">
          <div>
            <p className="text-[9px] uppercase tracking-[0.2em] text-[#C6B28A]">
              {isVI ? "Lên kế hoạch nghỉ dưỡng" : "Plan your stay"}
            </p>

            <h2 className="mt-2 font-display text-2xl">
              {isVI
                ? "Sẵn sàng cho kỳ nghỉ tiếp theo?"
                : "Ready for Your Next Escape?"}
            </h2>

            <p className="mt-2 text-xs leading-5 text-white/60">
              {isVI
                ? "Tiếp tục đến trang đặt chỗ của khu nghỉ dưỡng để lên kế hoạch cho kỳ nghỉ."
                : "Continue to the resort reservation page to plan your stay."}
            </p>
          </div>

          <Link
            to="/reserve"
            state={{ experience: "stay" }}
            className="inline-flex shrink-0 items-center justify-center border border-white/50 px-6 py-3 text-[10px] uppercase tracking-[0.15em] transition hover:bg-white hover:text-[#1B2B21]"
          >
            {isVI ? "Đặt chỗ ngay" : "Make a Reservation"}
          </Link>
        </section>

        <p className="text-[10px] leading-5 text-[#8A8C84]">
          {isVI
            ? "Danh mục và giá tham khảo lấy từ cơ sở dữ liệu. Giá cuối cùng và tình trạng phòng thực tế cần được khu nghỉ dưỡng xác nhận."
            : "The collection and guide prices come from the database. Final rates and actual room availability require resort confirmation."}
        </p>
      </div>

    </CustomerLayout>
  );
}

export default CustomerHotel;
