const labels = {
  requested: ["Chờ xác nhận", "Awaiting confirmation"],
  confirmed: ["Đã xác nhận", "Confirmed"],
  checked_in: ["Khách đã đến", "Guest checked in"],
  playing: ["Đang chơi", "Playing"],
  needs_review: ["Cần kiểm tra", "Needs review"],
  completed: ["Hoàn tất", "Completed"],
  no_show: ["Không đến", "No-show"],
  cancelled: ["Đã hủy", "Cancelled"],
};

export function golfPhaseLabel(phase, isVI) {
  return labels[phase]?.[isVI ? 0 : 1] || phase;
}
