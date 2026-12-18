/**
 * FRANCI.T HILLS GOLF & RESORT — GOLF MODULE CENTRAL DATA (PHASE 1)
 * Single Source of Truth cho toàn bộ dữ liệu Golf giữa Public, Customer và Admin.
 * Thiết kế thuần Domain Model, hoàn toàn độc lập với CSS framework, sẵn sàng chuyển đổi sang API/MySQL.
 */

// ============================================================================
// 1. DANH SÁCH 6 SÂN GOLF CHÍNH THỨC (GOLF_COURSES)
// Tuân thủ đúng dữ liệu đã công bố trên Public Website (Golf.jsx).
// Thông số chưa có (Par, Yardage) để null theo đúng yêu cầu kiểm toán.
// ============================================================================
export const GOLF_COURSES = [
  {
    id: "highland-championship",
    slug: "highland-championship",
    name: "Highland Championship",
    nameVI: "Sân Highland Championship",
    category: "Championship / 18 Holes",
    holes: 18,
    par: 72,
    yardage: 7420,
    formattedYardage: "7,420",
    description:
      "Our signature test of golf. Carved through ancient rock formations and demanding absolute precision from the tee. Host to the inaugural Highland Open.",
    descriptionVI:
      "Thử thách golf đặc trưng của khu nghỉ dưỡng. Được khắc tạc qua các khối đá cổ và đòi hỏi sự chính xác tuyệt đối từ điểm phát bóng. Nơi đăng cai giải Highland Open đầu tiên.",
    image: "/images/course-highland.png",
    isNightGolf: false,
    isActive: true,
  },
  {
    id: "lakeside",
    slug: "lakeside",
    name: "Lakeside",
    nameVI: "Sân Lakeside",
    category: "Resort / 18 Holes",
    holes: 18,
    par: 71,
    yardage: 6850,
    formattedYardage: "6,850",
    description:
      "A more forgiving layout where water comes into play on 14 holes. The panoramic views of the estate waters offer a tranquil, yet strategic round.",
    descriptionVI:
      "Thiết kế thoáng đãng hơn với hồ nước hiện diện ở 14 hố golf. Khung cảnh mặt nước yên bình mang đến một vòng chơi thư thái nhưng không kém phần chiến thuật.",
    image: "/images/course-lakeside.png",
    isNightGolf: false,
    isActive: true,
  },
  {
    id: "valley",
    slug: "valley",
    name: "Valley",
    nameVI: "Sân Valley",
    category: "Resort / 18 Holes",
    holes: 18,
    par: null,            // Chưa có dữ liệu xác nhận từ thiết kế
    yardage: null,        // Chưa có dữ liệu xác nhận từ thiết kế
    formattedYardage: null,
    description: "Sheltered layout with severe elevation changes.",
    descriptionVI: "Địa hình thung lũng che chắn với độ dốc và cao độ thay đổi ấn tượng.",
    image: "/images/course-valley.png",
    isNightGolf: false,
    isActive: true,
  },
  {
    id: "forest",
    slug: "forest",
    name: "Forest",
    nameVI: "Sân Forest",
    category: "Championship / 18 Holes",
    holes: 18,
    par: null,            // Chưa có dữ liệu xác nhận từ thiết kế
    yardage: null,        // Chưa có dữ liệu xác nhận từ thiết kế
    formattedYardage: null,
    description: "Tight, tree-lined fairways demanding accuracy.",
    descriptionVI: "Các đường fairway hẹp rợp bóng cây thông, đòi hỏi khả năng kiểm soát bóng chuẩn xác.",
    image: "/images/course-forest.png",
    isNightGolf: false,
    isActive: true,
  },
  {
    id: "executive",
    slug: "executive",
    name: "Executive",
    nameVI: "Sân Executive",
    category: "Executive / 9 Holes",
    holes: 9,
    par: null,            // Chưa có dữ liệu xác nhận từ thiết kế
    yardage: null,        // Chưa có dữ liệu xác nhận từ thiết kế
    formattedYardage: null,
    description: "A fast, challenging par-3 loop for afternoon practice.",
    descriptionVI: "Vòng chơi par-3 ngắn và giàu tính thử thách, lý tưởng cho các buổi luyện tập nhanh buổi chiều.",
    image: "/images/course-executive.png",
    isNightGolf: false,
    isActive: true,
  },
  {
    id: "night-golf",
    slug: "night-golf",
    name: "Night Golf",
    nameVI: "Sân Night Golf",
    category: "Night Golf / 9 Holes",
    holes: 9,
    par: null,            // Chưa có dữ liệu xác nhận từ thiết kế
    yardage: null,        // Chưa có dữ liệu xác nhận từ thiết kế
    formattedYardage: null,
    description: "Fully illuminated layout for evening play.",
    descriptionVI: "Sân golf 9 hố được trang bị hệ thống chiếu sáng toàn diện dành cho các vòng chơi buổi tối.",
    image: "/images/course-nightgolf.png",
    isNightGolf: true,
    isActive: true,
  },
];

// ============================================================================
// 2. QUY ĐỊNH SỐ LƯỢNG NGƯỜI CHƠI & TÍNH TOÁN FLIGHT (GOLF_BOOKING_RULES)
// ============================================================================
export const GOLF_BOOKING_RULES = {
  minPlayersPerBooking: 1,
  maxPlayersPerBooking: 8,

  /**
   * Tính toán phân bổ flight minh bạch, kiểm tra chặt chẽ đầu vào.
   * Không tự ý giới hạn hay âm thầm cắt giảm người chơi khi vượt quá quy định.
   *
   * @param {number|string} totalPlayers - Tổng số người chơi cần phân bổ
   * @param {number|null} maxCapacityPerFlight - Sức chứa tối đa của 1 flight (nếu Admin đã cấu hình)
   * @returns {{
   *   isValid: boolean,
   *   error?: string,
   *   totalPlayers: number,
   *   exceedsMaxBookingLimit: boolean,
   *   flightCapacityConfigured: boolean,
   *   flights: Array<{ flightNumber: number, players: number }>
   * }}
   */
  calculateFlights: (totalPlayers, maxCapacityPerFlight = null) => {
    // 1. Kiểm tra đầu vào rỗng (null, undefined, chuỗi rỗng)
    if (totalPlayers === null || totalPlayers === undefined || totalPlayers === "") {
      return {
        isValid: false,
        error: "Số lượng người chơi không được để trống.",
        totalPlayers,
        flights: [],
      };
    }

    // 2. Kiểm tra định dạng số (không chấp nhận NaN, Infinity, chuỗi ký tự không phải số)
    const rawNumber = Number(totalPlayers);
    if (!Number.isFinite(rawNumber) || Number.isNaN(rawNumber)) {
      return {
        isValid: false,
        error: "Số lượng người chơi không hợp lệ.",
        totalPlayers,
        flights: [],
      };
    }

    // 3. Nghiêm cấm số thập phân (không tự ý dùng Math.floor)
    if (!Number.isInteger(rawNumber)) {
      return {
        isValid: false,
        error: "Số lượng người chơi phải là số nguyên (không chấp nhận số thập phân).",
        totalPlayers: rawNumber,
        flights: [],
      };
    }

    // 4. Kiểm tra giá trị nhỏ hơn 1 (số âm hoặc 0)
    if (rawNumber < 1) {
      return {
        isValid: false,
        error: "Số lượng người chơi tối thiểu phải là 1 (không chấp nhận số 0 hoặc số âm).",
        totalPlayers: rawNumber,
        flights: [],
      };
    }

    // 5. Nếu vượt quá giới hạn booking tối đa (8 người): báo lỗi, không tự cắt giảm, không tạo flight
    if (rawNumber > GOLF_BOOKING_RULES.maxPlayersPerBooking) {
      return {
        isValid: false,
        error: `Số lượng người chơi không được vượt quá giới hạn ${GOLF_BOOKING_RULES.maxPlayersPerBooking} người cho một lượt đặt sân.`,
        totalPlayers: rawNumber,
        flights: [],
      };
    }

    // 6. Kiểm tra tham số sức chứa flight (maxCapacityPerFlight)
    // Nếu không truyền (null/undefined): giữ nguyên người chơi trong 1 nhóm
    if (maxCapacityPerFlight === null || maxCapacityPerFlight === undefined) {
      return {
        isValid: true,
        totalPlayers: rawNumber,
        flightCapacityConfigured: false,
        flights: [{ flightNumber: 1, players: rawNumber }],
      };
    }

    // Nếu ĐÃ TRUYỀN nhưng không phải số nguyên dương (số âm, 0, số thập phân, NaN):
    // Báo lỗi cấu hình rõ ràng, không tự làm tròn hay tự coi là chưa cấu hình
    const capacityNumber = Number(maxCapacityPerFlight);
    if (!Number.isFinite(capacityNumber) || !Number.isInteger(capacityNumber) || capacityNumber < 1) {
      return {
        isValid: false,
        error: "Sức chứa tối đa của mỗi flight phải là một số nguyên dương hợp lệ (không chấp nhận số 0, số âm hoặc số thập phân).",
        totalPlayers: rawNumber,
        flights: [],
      };
    }

    // 7. Phân bổ đều các flight khi cấu hình hợp lệ
    const flightCount = Math.ceil(rawNumber / capacityNumber);
    const basePlayers = Math.floor(rawNumber / flightCount);
    const remainder = rawNumber % flightCount;

    const flights = Array.from({ length: flightCount }, (_, index) => ({
      flightNumber: index + 1,
      players: basePlayers + (index < remainder ? 1 : 0),
    }));

    return {
      isValid: true,
      totalPlayers: rawNumber,
      flightCapacityConfigured: true,
      flights,
    };
  },
};

// ============================================================================
// 3. DANH SÁCH DỊCH VỤ ĐI KÈM (GOLF_ADD_ONS)
// Giá để null ở trạng thái chưa cấu hình.
// ============================================================================
export const GOLF_ADD_ONS = [
  {
    id: "caddie",
    code: "ADDON_CADDIE",
    name: "Caddie Service",
    nameVI: "Dịch vụ Caddie",
    description: "Dedicated professional caddie for your round.",
    descriptionVI: "Caddie chuyên nghiệp hỗ trợ suốt vòng chơi.",
    pricingUnit: "per_player",
    price: null,
    isConfigured: false,
    isRequired: false,
  },
  {
    id: "golf-cart",
    code: "ADDON_CART",
    name: "Golf Cart",
    nameVI: "Xe điện sân golf",
    description: "Electric cart for comfortable course navigation.",
    descriptionVI: "Xe điện di chuyển tiện nghi trên sân.",
    pricingUnit: "per_cart",
    price: null,
    isConfigured: false,
    isRequired: false,
  },
  {
    id: "club-rental",
    code: "ADDON_CLUB_RENTAL",
    name: "Club Rental",
    nameVI: "Thuê bộ gậy golf",
    description: "Premium golf club set for your game.",
    descriptionVI: "Bộ gậy golf tiêu chuẩn cao cấp phục vụ vòng chơi.",
    pricingUnit: "per_set",
    price: null,
    isConfigured: false,
    isRequired: false,
  },
];

// ============================================================================
// 4. CẤU TRÚC BẢNG GIÁ (GOLF_PRICING_TABLE)
// Phân biệt rõ giữa:
// - null: Giá chưa cấu hình
// - "NOT_APPLICABLE": Loại giá không áp dụng (ví dụ sân 9 hố không có giá 18 hố)
// ============================================================================
export const GOLF_PRICING_TABLE = {
  dayTypes: {
    WEEKDAY: { code: "weekday", name: "Weekday", nameVI: "Ngày thường (Thứ 2 - Thứ 6)" },
    WEEKEND: { code: "weekend", name: "Weekend & Holiday", nameVI: "Cuối tuần & Ngày lễ" },
  },
  guestTypes: {
    MEMBER: { code: "member", name: "Member", nameVI: "Hội viên" },
    RESORT_GUEST: { code: "resort_guest", name: "Resort Guest", nameVI: "Khách lưu trú" },
    VISITOR: { code: "visitor", name: "Daily Visitor", nameVI: "Khách vãng lai" },
  },

  coursePricing: GOLF_COURSES.map((course) => {
    const isNineHolesOnly = course.holes === 9;

    return {
      courseId: course.id,
      courseName: course.name,
      availableHoles: {
        supported: isNineHolesOnly ? [9] : [18],
        allowsHalfRound: null, // Chưa xác nhận liệu sân 18 hố có mở booking 9 hố hay không
        isConfirmed: false,
      },
      isConfigured: false,
      rates: {
        weekday: {
          member: {
            greenFee9Holes: null,
            greenFee18Holes: isNineHolesOnly ? "NOT_APPLICABLE" : null,
          },
          resort_guest: {
            greenFee9Holes: null,
            greenFee18Holes: isNineHolesOnly ? "NOT_APPLICABLE" : null,
          },
          visitor: {
            greenFee9Holes: null,
            greenFee18Holes: isNineHolesOnly ? "NOT_APPLICABLE" : null,
          },
        },
        weekend: {
          member: {
            greenFee9Holes: null,
            greenFee18Holes: isNineHolesOnly ? "NOT_APPLICABLE" : null,
          },
          resort_guest: {
            greenFee9Holes: null,
            greenFee18Holes: isNineHolesOnly ? "NOT_APPLICABLE" : null,
          },
          visitor: {
            greenFee9Holes: null,
            greenFee18Holes: isNineHolesOnly ? "NOT_APPLICABLE" : null,
          },
        },
      },
    };
  }),
};

// ============================================================================
// 5. CẤU TRÚC TEE TIME DO ADMIN QUẢN LÝ (GOLF_TEE_TIME_SCHEDULES)
// Cung cấp schema rỗng, hoàn toàn chờ Admin cấu hình.
// ============================================================================
export const GOLF_TEE_TIME_SCHEDULES = GOLF_COURSES.map((course) => ({
  courseId: course.id,
  courseName: course.name,
  isConfigured: false,
  operatingWindow: {
    openTime: null,
    closeTime: null,
    slotIntervalMinutes: null,
  },
  slots: [],
}));

// ============================================================================
// 6. TRẠNG THÁI BOOKING GOLF DÙNG CHUNG (GOLF_BOOKING_STATUS)
// Thuần dữ liệu nghiệp vụ, không chứa class CSS giao diện.
// Bổ sung đầy đủ trạng thái REJECTED (Admin từ chối).
// ============================================================================
export const GOLF_BOOKING_STATUS = {
  PENDING: {
    code: "PENDING",
    labelEN: "Pending Confirmation",
    labelVI: "Chờ xác nhận",
    description: "Yêu cầu đặt sân đang chờ ban quản trị xem xét.",
  },
  CONFIRMED: {
    code: "CONFIRMED",
    labelEN: "Confirmed",
    labelVI: "Đã xác nhận",
    description: "Lịch chơi đã được xác nhận chính thức.",
  },
  CHECKED_IN: {
    code: "CHECKED_IN",
    labelEN: "Checked In",
    labelVI: "Đã check-in",
    description: "Khách đã có mặt tại nhà câu lạc bộ và làm thủ tục nhận caddie/xe.",
  },
  IN_PLAY: {
    code: "IN_PLAY",
    labelEN: "In Play",
    labelVI: "Đang trên sân",
    description: "Khách đang trong vòng chơi trên sân.",
  },
  COMPLETED: {
    code: "COMPLETED",
    labelEN: "Completed",
    labelVI: "Đã hoàn thành",
    description: "Vòng chơi đã kết thúc.",
  },
  CANCELLED: {
    code: "CANCELLED",
    labelEN: "Cancelled",
    labelVI: "Đã hủy",
    description: "Lịch đặt đã bị khách hủy bỏ.",
  },
  REJECTED: {
    code: "REJECTED",
    labelEN: "Rejected",
    labelVI: "Đã từ chối",
    description: "Yêu cầu đặt sân bị từ chối bởi ban quản trị (sân bảo trì, thời tiết, hết chỗ).",
  },
};
