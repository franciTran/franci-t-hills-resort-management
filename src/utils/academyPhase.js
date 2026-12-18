const labels = {
  requested: ["Chờ xác nhận", "Awaiting confirmation"],
  confirmed: ["Đã xác nhận", "Confirmed"],
  checked_in: ["Học viên đã đến", "Learner checked in"],
  teaching: ["Đang học", "Lesson in progress"],
  needs_review: ["Cần kiểm tra", "Needs review"],
  completed: ["Hoàn tất", "Completed"],
  no_show: ["Không đến", "No-show"],
  cancelled: ["Đã hủy", "Cancelled"],
};

export function academyPhaseLabel(phase, isVI) {
  return labels[phase]?.[isVI ? 0 : 1] || phase;
}
